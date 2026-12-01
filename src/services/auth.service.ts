import "server-only";
import { clientEnv } from "@/config";
import { getPrismaClient, runInTransaction } from "@/db";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import {
  EMAIL_VERIFICATION_TTL_MS,
  PASSWORD_RESET_TTL_MS,
  generateToken,
  hashToken,
} from "@/lib/auth/tokens";
import { sendEmail } from "@/lib/email/send";
import {
  passwordChangedEmail,
  passwordResetEmail,
  verificationEmail,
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

/** Creates a customer account and emails a verification link. */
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

  // Email problems must never fail signup — the account exists either way and the
  // customer can resend verification from their account page.
  await sendVerificationEmail(user.email, locale).catch((error) =>
    console.error("[auth] verification email failed", error),
  );
  await sendEmail(welcomeEmail(user.email, user.name, locale)).catch((error) =>
    console.error("[auth] welcome email failed", error),
  );

  return { id: user.id, email: user.email, name: user.name };
}

/** Issues a fresh 24h verification link, replacing any previous one. */
export async function sendVerificationEmail(email: string, locale: Locale): Promise<void> {
  const prisma = getPrismaClient();
  const user = await prisma.user.findUnique({ where: { email }, select: { emailVerified: true } });
  if (!user || user.emailVerified) return;

  const token = generateToken();
  await runInTransaction(async (tx) => {
    await tx.verificationToken.deleteMany({ where: { identifier: email } });
    await tx.verificationToken.create({
      data: {
        identifier: email,
        token: hashToken(token),
        expires: new Date(Date.now() + EMAIL_VERIFICATION_TTL_MS),
      },
    });
  });

  const url = absoluteUrl(`/verify-email?email=${encodeURIComponent(email)}&token=${token}`);
  await sendEmail(verificationEmail(email, url, locale));
}

export type VerifyEmailResult = "verified" | "already_verified" | "invalid";

/** Consumes a verification link (single use). */
export async function verifyEmail(email: string, token: string): Promise<VerifyEmailResult> {
  const prisma = getPrismaClient();
  const record = await prisma.verificationToken.findUnique({ where: { token: hashToken(token) } });

  if (!record || record.identifier !== email) {
    const user = await prisma.user.findUnique({ where: { email }, select: { emailVerified: true } });
    return user?.emailVerified ? "already_verified" : "invalid";
  }

  await runInTransaction(async (tx) => {
    await tx.verificationToken.delete({ where: { token: record.token } });
    if (record.expires > new Date()) {
      await tx.user.update({ where: { email }, data: { emailVerified: new Date() } });
    }
  });
  return record.expires > new Date() ? "verified" : "invalid";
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
