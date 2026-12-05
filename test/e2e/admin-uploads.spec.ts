import { expect, test } from "@playwright/test";
import { ADMIN, pngBytes, signIn, testDb, useEnglish } from "./helpers";

test.beforeEach(async ({ context, baseURL }) => {
  await useEnglish(context, baseURL!);
});

test("a phone-sized photo is shrunk below Vercel's 4.5 MB limit before upload", async ({ page }) => {
  await signIn(page, ADMIN, "/admin/products/new");
  await page.getByRole("button", { name: "+ Add colour" }).click();

  const big = pngBytes([0, 0, 0], { width: 3200, height: 2400, noise: true });
  expect(big.length).toBeGreaterThan(8 * 1024 * 1024); // bigger than even the server's own limit

  const sent: number[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith("/api/admin/uploads")) sent.push(r.postDataBuffer()?.length ?? 0);
  });
  await page.locator('.adm-color input[type="file"]').setInputFiles({ name: "IMG_2041.png", mimeType: "image/png", buffer: big });
  await expect(page.locator(".adm-color .adm-img img")).toHaveCount(1, { timeout: 20_000 });
  expect(sent).toHaveLength(1);
  expect(sent[0]).toBeLessThan(4.5 * 1024 * 1024);
});

test("signed out while editing: a clear notice, sign in in a new tab, nothing typed is lost", async ({ page, context }) => {
  await signIn(page, ADMIN, "/admin/products/new");
  await page.getByLabel("Name", { exact: true }).fill("Half-filled product");
  await page.getByRole("button", { name: "+ Add colour" }).click();

  // As if signed out elsewhere (or timed out): the sign-in stops being valid, the page stays open.
  await page.waitForTimeout(1100);
  await testDb().user.update({ where: { email: ADMIN.email }, data: { sessionsValidAfter: new Date() } });
  await page.waitForTimeout(1100); // the next sign-in starts in a later second

  await page.locator('.adm-color input[type="file"]').setInputFiles({ name: "a.png", mimeType: "image/png", buffer: pngBytes() });
  const notice = page.getByRole("alert").filter({ hasText: "You were signed out" });
  await expect(notice).toBeVisible();
  await expect(page.locator(".adm-color .adm-img img")).toHaveCount(0);

  // Sign in again in a new tab, as the notice says.
  const [tab] = await Promise.all([context.waitForEvent("page"), notice.getByRole("link", { name: "Sign in (new tab)" }).click()]);
  await tab.getByLabel("Email").fill(ADMIN.email);
  await tab.getByLabel("Password", { exact: true }).fill(ADMIN.password);
  await tab.getByRole("button", { name: "Sign in", exact: true }).click();
  await tab.waitForURL((url) => url.pathname === "/admin"); // (the login URL itself ends in "callbackUrl=/admin")
  await tab.close();

  // Back in the editor: what was typed is still there, and the upload now works.
  await notice.getByRole("button", { name: "I’ve signed in" }).click();
  await expect(page.getByLabel("Name", { exact: true })).toHaveValue("Half-filled product");
  await page.locator('.adm-color input[type="file"]').setInputFiles({ name: "a.png", mimeType: "image/png", buffer: pngBytes() });
  await expect(page.locator(".adm-color .adm-img img")).toHaveCount(1);
});
