import { createHash, randomBytes } from "node:crypto";
import { crc32, deflateSync } from "node:zlib";
import { PrismaClient } from "@prisma/client";
import { expect, type BrowserContext, type Page } from "@playwright/test";
import { testDatabaseUrl } from "../support/test-env";

export const ADMIN = { email: "admin@valour.mn", password: process.env.SEED_ADMIN_PASSWORD ?? "" };
export const CUSTOMER = { email: "sara@example.com", password: process.env.SEED_CUSTOMER_PASSWORD ?? "" };

/**
 * The website is English only now (only the payment page and emails are in
 * Mongolian), so there's nothing to switch. Kept so older tests read the same.
 */
export async function useEnglish(context: BrowserContext, baseURL: string) {
  void context;
  void baseURL;
}

export async function signIn(page: Page, user: { email: string; password: string }, callbackUrl = "/account", landsOn?: RegExp) {
  if (!user.password) throw new Error("Set SEED_ADMIN_PASSWORD / SEED_CUSTOMER_PASSWORD in .env");
  await page.goto(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(landsOn ?? new RegExp(`${callbackUrl.replace(/[?]/g, "\\?")}$`));
}

/** A real 40×50 solid-colour PNG generated in memory (for upload tests). */
export function pngBytes(rgb: [number, number, number] = [168, 82, 48], size?: { width: number; height: number; noise?: boolean }): Buffer {
  const width = size?.width ?? 40;
  const height = size?.height ?? 50;
  const solid = Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: width }, () => rgb).flat())]);
  // Random pixels don't compress, so a big noisy PNG is as heavy as a phone photo.
  const raw = size?.noise
    ? Buffer.concat(Array.from({ length: height }, () => Buffer.concat([Buffer.from([0]), randomBytes(width * 3)])))
    : Buffer.concat(Array.from({ length: height }, () => solid));
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body) >>> 0);
    return Buffer.concat([len, body, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

let db: PrismaClient | null = null;
/** The e2e server's database (always a *_test database). */
export function testDb(): PrismaClient {
  db ??= new PrismaClient({ datasources: { db: { url: testDatabaseUrl() } } });
  return db;
}

/**
 * Replaces the emailed sign-up code with a known one. Only the code's hash is
 * stored, so tests can't read the real one — they plant their own the same way.
 */
export async function plantVerificationCode(email: string, code = "246810") {
  const user = await testDb().user.findUniqueOrThrow({ where: { email: email.trim().toLowerCase() } });
  const data = {
    codeHash: createHash("sha256").update(`${user.id}:${code}`).digest("hex"),
    expiresAt: new Date(Date.now() + 15 * 60_000),
    attempts: 0,
    sentAt: new Date(),
  };
  await testDb().emailVerificationCode.upsert({ where: { userId: user.id }, create: { userId: user.id, ...data }, update: data });
  return code;
}

/** Signs up a new customer and enters the email code; ends on /account. */
export async function registerAndVerify(page: Page, opts: { email: string; name?: string; password?: string }) {
  const password = opts.password ?? "Valour2026";
  await page.goto("/register");
  await page.getByLabel("Full name").fill(opts.name ?? "E2E Shopper");
  await page.getByLabel("Email").fill(opts.email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/verify-email/);
  const code = await plantVerificationCode(opts.email);
  await page.getByLabel("6-digit code").fill(code);
  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect(page).toHaveURL(/\/account\?welcome=1$/);
}
