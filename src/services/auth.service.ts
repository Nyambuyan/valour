import "server-only";
import { randomInt, timingSafeEqual } from "node:crypto";
import { clientEnv } from "@/config";
import { getPrismaClient, runInTransaction } from "@/db";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { PASSWORD_RESET_TTL_MS, generateToken, hashToken } from "@/lib/auth/tokens";
import { emailDeliveryAvailable, sendEmail } from "@/lib/email/send";
import {
  passwordChangedEmail,
  passwordResetEmail,
  verificationCodeEmail,
  welcomeEmail,
} from "@/lib/email/templates";
import type { LoginInput, RegisterInput, ResetPasswordInput } from "@/schemas/auth.schema";
import type { Locale } from "@/types";
import { ConflictError, ValidationError } from "./base.service";

const toDbLocale = (locale: Locale): "MN" | "EN" => (locale === "en" ? "EN" : "MN");
const fromDbLocale = (locale: "MN" | "EN"): Locale => (locale === "EN" ? "en" : "mn");

function absoluteUrl(path: string): string {
  return new URL(path, clientEnv.NEXT_PUBLIC_APP_URL).toString();
}

/** The minimal identity NextAuth puts in the session token. */
export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string | null;
}

/**
 * Checks email + password. Returns null for any failure (unknown email, wrong
 * password, blocked account, Google-only account) so callers cannot tell which.
 */
export async function authenticateWithPassword(input: LoginInput): Promise<AuthenticatedUser | null> {
  const prisma = getPrismaClient();
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  const valid = await verifyPassword(input.password, user?.passwordHash);
  if (!user || !valid || user.isBlocked) return null;
  return { id: user.id, email: user.email, name: user.name };
}

/**
 * Creates a customer account and emails a 6-digit code. The account can't be
 * used signed-in until the code is entered (see getServerSession).
 */
export async function registerUser(input: RegisterInput, locale: Locale): Promise<AuthenticatedUser> {
  const prisma = getPrismaClient();
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });
  if (existing) throw new ConflictError("email_taken");

  const passwordHash = await hashPassword(input.password);
  const user = await prisma.user.create({
    data: {
      email: input.email,
      name: input.name,
      passwordHash,
      role: "CUSTOMER",
      locale: toDbLocale(locale),
    },
  });

  // An email problem must not fail signup: the customer can ask for a new code
  // on the code screen. Without email delivery there's no code step at all.
  if (emailDeliveryAvailable()) {
    await sendVerificationCode(user.id).catch((error) => console.error("[auth] verification code email failed", error));
  }

  return { id: user.id, email: user.email, name: user.name };
}

export const VERIFICATION_CODE_TTL_MS = 15 * 60 * 1000;
export const VERIFICATION_MAX_ATTEMPTS = 5;
export const VERIFICATION_RESEND_COOLDOWN_MS = 60 * 1000;

const codeHash = (userId: string, code: string) => hashToken(`${userId}:${code}`);

/**
 * Emails a fresh 6-digit code (replacing any earlier one). At most one per
 * minute per account. Returns "sent", "already_verified" or "too_soon".
 */
export async function sendVerificationCode(userId: string, now = new Date()): Promise<"sent" | "already_verified" | "too_soon"> {
  const prisma = getPrismaClient();
  const user = await prisma.user.findUnique({ where: { id: userId }, include: { emailCode: true } });
  if (!user) throw new ValidationError("unknown_user");
  if (user.emailVerified) return "already_verified";
  if (user.emailCode && now.getTime() - user.emailCode.sentAt.getTime() < VERIFICATION_RESEND_COOLDOWN_MS) return "too_soon";

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const data = { codeHash: codeHash(user.id, code), expiresAt: new Date(now.getTime() + VERIFICATION_CODE_TTL_MS), attempts: 0, sentAt: now };
  await prisma.emailVerificationCode.upsert({ where: { userId: user.id }, create: { userId: user.id, ...data }, update: data });
  await sendEmail(verificationCodeEmail(user.email, code, fromDbLocale(user.locale)));
  return "sent";
}

export type VerifyCodeResult = "verified" | "already_verified" | "wrong_code" | "expired_code" | "too_many_attempts" | "no_code";

/**
 * Checks a typed code. Each code allows 5 wrong guesses, then a new one must be
 * requested. On success the email is marked verified and the welcome email sent.
 */
export async function verifyEmailCode(userId: string, code: string, now = new Date()): Promise<VerifyCodeResult> {
  const prisma = getPrismaClient();
  const result = await runInTransaction(async (tx): Promise<VerifyCodeResult> => {
    // Lock the code row so parallel guesses are counted one by one.
    const rows = await tx.$queryRaw<{ userId: string }[]>`SELECT "userId" FROM "EmailVerificationCode" WHERE "userId" = ${userId} FOR UPDATE`;
    const user = await tx.user.findUnique({ where: { id: userId }, select: { emailVerified: true } });
    if (!user) return "no_code";
    if (user.emailVerified) return "already_verified";
    if (!rows[0]) return "no_code";
    const record = await tx.emailVerificationCode.findUniqueOrThrow({ where: { userId } });
    if (record.attempts >= VERIFICATION_MAX_ATTEMPTS) return "too_many_attempts";
    if (record.expiresAt <= now) return "expired_code";

    const expected = Buffer.from(record.codeHash);
    const given = Buffer.from(codeHash(userId, code));
    if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
      const updated = await tx.emailVerificationCode.update({ where: { userId }, data: { attempts: { increment: 1 } } });
      return updated.attempts >= VERIFICATION_MAX_ATTEMPTS ? "too_many_attempts" : "wrong_code";
    }
    await tx.user.update({ where: { id: userId }, data: { emailVerified: now } });
    await tx.emailVerificationCode.delete({ where: { userId } });
    return "verified";
  });

  if (result === "verified") {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    await sendEmail(welcomeEmail(user.email, user.name, fromDbLocale(user.locale))).catch((error) =>
      console.error("[auth] welcome email failed", error),
    );
  }
  return result;
}

/**
 * Emails a 1-hour reset link if the account exists. Always resolves the same
 * way so the form cannot be used to discover registered emails.
 */
export async function requestPasswordReset(email: string, fallbackLocale: Locale): Promise<void> {
  const prisma = getPrismaClient();
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || user.isBlocked) return;

  const token = generateToken();
  await runInTransaction(async (tx) => {
    // Only the newest link works.
    await tx.passwordResetToken.deleteMany({ where: { userId: user.id } });
    await tx.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + PASSWORD_RESET_TTL_MS),
      },
    });
  });

  const locale = user.locale ? fromDbLocale(user.locale) : fallbackLocale;
  await sendEmail(passwordResetEmail(user.email, absoluteUrl(`/reset-password?token=${token}`), locale));
}

/** Returns true when a reset link is still usable (for rendering the form). */
export async function isPasswordResetTokenValid(token: string): Promise<boolean> {
  const record = await getPrismaClient().passwordResetToken.findUnique({
    where: { tokenHash: hashToken(token) },
    select: { expiresAt: true, usedAt: true },
  });
  return !!record && !record.usedAt && record.expiresAt > new Date();
}

/**
 * Sets a new password from a reset link, then signs out every existing session
 * (sessionsValidAfter) and confirms by email. Also marks the email verified —
 * following the link proves the user controls the inbox.
 */
export async function resetPassword(input: ResetPasswordInput): Promise<void> {
  const prisma = getPrismaClient();
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(input.token) },
    include: { user: true },
  });
  if (!record || record.usedAt || record.expiresAt <= new Date() || record.user.isBlocked) {
    throw new ValidationError("invalid_token");
  }

  const passwordHash = await hashPassword(input.password);
  const now = new Date();
  await runInTransaction(async (tx) => {
    await tx.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: now } });
    await tx.passwordResetToken.deleteMany({ where: { userId: record.userId, id: { not: record.id } } });
    await tx.user.update({
      where: { id: record.userId },
      data: {
        passwordHash,
        sessionsValidAfter: now,
        emailVerified: record.user.emailVerified ?? now,
      },
    });
  });

  await sendEmail(passwordChangedEmail(record.user.email, fromDbLocale(record.user.locale))).catch((error) =>
    console.error("[auth] password-changed email failed", error),
  );
}
