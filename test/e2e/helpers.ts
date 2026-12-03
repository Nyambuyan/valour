import { crc32, deflateSync } from "node:zlib";
import { expect, type BrowserContext, type Page } from "@playwright/test";

export const ADMIN = { email: "admin@valour.mn", password: process.env.SEED_ADMIN_PASSWORD ?? "" };
export const CUSTOMER = { email: "sara@example.com", password: process.env.SEED_CUSTOMER_PASSWORD ?? "" };

/** English UI for stable selectors (the store defaults to Mongolian). */
export async function useEnglish(context: BrowserContext, baseURL: string) {
  await context.addCookies([{ name: "valour_locale", value: "en", url: baseURL }]);
}

export async function signIn(page: Page, user: { email: string; password: string }, callbackUrl = "/account") {
  if (!user.password) throw new Error("Set SEED_ADMIN_PASSWORD / SEED_CUSTOMER_PASSWORD in .env");
  await page.goto(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`${callbackUrl.replace(/[?]/g, "\\?")}$`));
}

/** A real 40×50 solid-colour PNG generated in memory (for upload tests). */
export function pngBytes(rgb: [number, number, number] = [168, 82, 48]): Buffer {
  const width = 40;
  const height = 50;
  const row = Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: width }, () => rgb).flat())]);
  const raw = Buffer.concat(Array.from({ length: height }, () => row));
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
