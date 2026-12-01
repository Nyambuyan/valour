import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { EmailMessage } from "@/lib/email/send";

// Capture outgoing email so tests can follow verification / reset links.
const outbox: EmailMessage[] = [];
vi.mock("@/lib/email/send", () => ({
  sendEmail: async (message: EmailMessage) => {
    outbox.push(message);
  },
}));

const { getPrismaClient } = await import("@/db");
const auth = await import("@/services/auth.service");
const { ConflictError, ValidationError } = await import("@/services/base.service");

const prisma = getPrismaClient();
const email = `it-${Date.now()}@example.com`;
const password = "Valour2026";

/** Pulls the token out of the last email's link. */
function lastToken(): string {
  const text = outbox.at(-1)?.text ?? "";
  const match = text.match(/token=([A-Za-z0-9_-]+)/);
  if (!match) throw new Error(`No token in email: ${text}`);
  return match[1];
}

beforeEach(() => {
  outbox.length = 0;
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email } });
});

describe("registration & password login", () => {
  it("creates a customer, hashes the password and sends verification + welcome", async () => {
    const user = await auth.registerUser({ name: "Test User", email, password, confirmPassword: password }, "en");
    const row = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });

    expect(row.role).toBe("CUSTOMER");
    expect(row.passwordHash).toMatch(/^\$2[aby]\$12\$/);
    expect(row.passwordHash).not.toContain(password);
    expect(row.emailVerified).toBeNull();
    expect(outbox.map((m) => m.subject)).toEqual(["Confirm your email", "Welcome to Valour"]);
  });

  it("refuses a second account with the same email", async () => {
    await expect(
      auth.registerUser({ name: "Dup", email, password, confirmPassword: password }, "en"),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("authenticates only with the right password", async () => {
    expect(await auth.authenticateWithPassword({ email, password })).toMatchObject({ email });
    expect(await auth.authenticateWithPassword({ email, password: "Wrong2026" })).toBeNull();
    expect(await auth.authenticateWithPassword({ email: "nobody@example.com", password })).toBeNull();
  });

  it("blocks sign-in for blocked accounts", async () => {
    await prisma.user.update({ where: { email }, data: { isBlocked: true } });
    expect(await auth.authenticateWithPassword({ email, password })).toBeNull();
    await prisma.user.update({ where: { email }, data: { isBlocked: false } });
  });
});

describe("email verification", () => {
  it("verifies once; the link can't be reused", async () => {
    await auth.sendVerificationEmail(email, "en");
    const token = lastToken();

    expect(await auth.verifyEmail(email, token)).toBe("verified");
    expect((await prisma.user.findUniqueOrThrow({ where: { email } })).emailVerified).not.toBeNull();
    expect(await auth.verifyEmail(email, token)).toBe("already_verified");
  });

  it("stores only a hash of the token", async () => {
    await prisma.user.update({ where: { email }, data: { emailVerified: null } });
    await auth.sendVerificationEmail(email, "en");
    const token = lastToken();
    const rows = await prisma.verificationToken.findMany({ where: { identifier: email } });
    expect(rows).toHaveLength(1);
    expect(rows[0].token).not.toBe(token);
    await auth.verifyEmail(email, token);
  });

  it("rejects a token issued for a different email", async () => {
    expect(await auth.verifyEmail("other@example.com", "x".repeat(43))).toBe("invalid");
  });
});

describe("password reset", () => {
  it("does nothing visible for unknown emails", async () => {
    await auth.requestPasswordReset("ghost@example.com", "en");
    expect(outbox).toHaveLength(0);
  });

  it("resets the password, revokes sessions and burns the link", async () => {
    await auth.requestPasswordReset(email, "en");
    const token = lastToken();
    expect(await auth.isPasswordResetTokenValid(token)).toBe(true);

    const before = Date.now();
    await auth.resetPassword({ token, password: "NewValour2027", confirmPassword: "NewValour2027" });

    const user = await prisma.user.findUniqueOrThrow({ where: { email } });
    expect(user.sessionsValidAfter!.getTime()).toBeGreaterThanOrEqual(before - 1000);
    expect(await auth.authenticateWithPassword({ email, password })).toBeNull();
    expect(await auth.authenticateWithPassword({ email, password: "NewValour2027" })).not.toBeNull();
    expect(outbox.at(-1)?.subject).toBe("Your password was changed");

    expect(await auth.isPasswordResetTokenValid(token)).toBe(false);
    await expect(
      auth.resetPassword({ token, password: "Another2028", confirmPassword: "Another2028" }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("only the newest reset link works", async () => {
    await auth.requestPasswordReset(email, "en");
    const first = lastToken();
    await auth.requestPasswordReset(email, "en");
    const second = lastToken();
    expect(await auth.isPasswordResetTokenValid(first)).toBe(false);
    expect(await auth.isPasswordResetTokenValid(second)).toBe(true);
  });

  it("rejects expired links", async () => {
    await auth.requestPasswordReset(email, "en");
    const token = lastToken();
    await prisma.passwordResetToken.updateMany({ where: { user: { email } }, data: { expiresAt: new Date(Date.now() - 1000) } });
    expect(await auth.isPasswordResetTokenValid(token)).toBe(false);
    await expect(
      auth.resetPassword({ token, password: "Another2028", confirmPassword: "Another2028" }),
    ).rejects.toBeInstanceOf(ValidationError);
  });
});
