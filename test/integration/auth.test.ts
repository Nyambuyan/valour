import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { EmailMessage } from "@/lib/email/send";

// Capture outgoing email so tests can follow verification / reset links.
const outbox: EmailMessage[] = [];
vi.mock("@/lib/email/send", () => ({
  sendEmail: async (message: EmailMessage) => {
    outbox.push(message);
  },
  emailDeliveryAvailable: () => true,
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
    // Only the code at sign-up; the welcome email waits until the code is entered.
    expect(outbox.map((m) => m.subject)).toEqual([expect.stringMatching(/^Your Valour code: \d{6}$/)]);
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

describe("email verification code", () => {
  const userIdOf = async () => (await prisma.user.findUniqueOrThrow({ where: { email } })).id;
  const lastCode = () => {
    const m = outbox.at(-1)?.subject.match(/(\d{6})$/);
    if (!m) throw new Error(`No code in: ${outbox.at(-1)?.subject}`);
    return m[1];
  };
  const resetCode = async () => {
    const id = await userIdOf();
    await prisma.user.update({ where: { id }, data: { emailVerified: null } });
    await prisma.emailVerificationCode.deleteMany({ where: { userId: id } });
    return id;
  };

  it("stores only a hash and verifies once, then sends the welcome email", async () => {
    const id = await resetCode();
    expect(await auth.sendVerificationCode(id)).toBe("sent");
    const code = lastCode();
    const row = await prisma.emailVerificationCode.findUniqueOrThrow({ where: { userId: id } });
    expect(row.codeHash).not.toContain(code);

    outbox.length = 0;
    expect(await auth.verifyEmailCode(id, code)).toBe("verified");
    expect((await prisma.user.findUniqueOrThrow({ where: { id } })).emailVerified).not.toBeNull();
    expect(await prisma.emailVerificationCode.count({ where: { userId: id } })).toBe(0);
    expect(outbox.map((m) => m.subject)).toEqual(["Welcome to Valour"]);
    expect(await auth.verifyEmailCode(id, code)).toBe("already_verified");
    expect(await auth.sendVerificationCode(id)).toBe("already_verified");
  });

  it("allows one new code per minute; a new code replaces the old one", async () => {
    const id = await resetCode();
    const t0 = new Date();
    await auth.sendVerificationCode(id, t0);
    const first = lastCode();
    expect(await auth.sendVerificationCode(id, new Date(t0.getTime() + 30_000))).toBe("too_soon");
    expect(await auth.sendVerificationCode(id, new Date(t0.getTime() + 61_000))).toBe("sent");
    const second = lastCode();
    if (first !== second) expect(await auth.verifyEmailCode(id, first, new Date(t0.getTime() + 62_000))).toBe("wrong_code");
    expect(await auth.verifyEmailCode(id, second, new Date(t0.getTime() + 62_000))).toBe("verified");
  });

  it("stops a code after 5 wrong guesses, even if the right one comes next", async () => {
    const id = await resetCode();
    await auth.sendVerificationCode(id);
    const code = lastCode();
    const wrong = code === "000000" ? "111111" : "000000";
    for (let i = 0; i < 4; i++) expect(await auth.verifyEmailCode(id, wrong)).toBe("wrong_code");
    expect(await auth.verifyEmailCode(id, wrong)).toBe("too_many_attempts");
    expect(await auth.verifyEmailCode(id, code)).toBe("too_many_attempts");
    expect((await prisma.user.findUniqueOrThrow({ where: { id } })).emailVerified).toBeNull();
  });

  it("counts parallel guesses one by one", async () => {
    const id = await resetCode();
    await auth.sendVerificationCode(id);
    const wrong = lastCode() === "000000" ? "111111" : "000000";
    await Promise.all(Array.from({ length: 8 }, () => auth.verifyEmailCode(id, wrong)));
    expect((await prisma.emailVerificationCode.findUniqueOrThrow({ where: { userId: id } })).attempts).toBe(5);
  });

  it("expires after 15 minutes", async () => {
    const id = await resetCode();
    const t0 = new Date();
    await auth.sendVerificationCode(id, t0);
    expect(await auth.verifyEmailCode(id, lastCode(), new Date(t0.getTime() + 15 * 60_000 + 1))).toBe("expired_code");
  });

  it("accepts spaced codes but nothing that isn't 6 digits", async () => {
    const { verifyCodeSchema } = await import("@/schemas/auth.schema");
    expect(verifyCodeSchema.parse({ code: " 123 456 " }).code).toBe("123456");
    expect(verifyCodeSchema.safeParse({ code: "12345" }).success).toBe(false);
    expect(verifyCodeSchema.safeParse({ code: "12345a" }).success).toBe(false);
  });

  it("leaves the account verified for the tests that follow", async () => {
    const id = await userIdOf();
    await prisma.user.update({ where: { id }, data: { emailVerified: new Date() } });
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
