import { expect, test } from "@playwright/test";
import { CUSTOMER, plantVerificationCode, signIn, testDb, useEnglish } from "./helpers";

test.beforeEach(async ({ context, baseURL }) => {
  await useEnglish(context, baseURL!);
});

test("a new customer must enter the emailed code before using the account", async ({ page }) => {
  const email = `e2e-${Date.now()}@example.com`;
  await page.goto("/register");
  await page.getByLabel("Full name").fill("E2E Shopper");
  await page.getByLabel("Email").fill(`  ${email.toUpperCase()}  `); // pasted with spaces + caps
  await page.getByLabel("Password", { exact: true }).fill("Valour2026");
  // The eye button shows what was typed, and hides it again.
  const pw = page.getByLabel("Password", { exact: true });
  await page.getByRole("button", { name: "Show password" }).first().click();
  await expect(pw).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Hide password" }).first().click();
  await expect(pw).toHaveAttribute("type", "password");
  await page.getByLabel("Confirm password").fill("Valour2026");
  await page.getByRole("button", { name: "Create account" }).click();

  // Code screen; the account is locked until the code is entered.
  await expect(page).toHaveURL(/\/verify-email/);
  await expect(page.getByText(email)).toBeVisible();
  await page.goto("/account/orders");
  await expect(page).toHaveURL(/\/verify-email\?callbackUrl=%2Faccount%2Forders/);
  await expect(page.getByRole("link", { name: "Sign in" }).first()).toBeVisible(); // header: not signed in yet

  // Wrong code, then a format error, then the right one.
  const code = await plantVerificationCode(email);
  await page.getByLabel("6-digit code").fill(code === "111111" ? "222222" : "111111");
  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect(page.getByText("That code isn’t right")).toBeVisible();
  await page.getByLabel("6-digit code").fill("12");
  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect(page.getByText("Enter the 6 digits from the email")).toBeVisible();
  await page.getByLabel("6-digit code").fill(`${code.slice(0, 3)} ${code.slice(3)}`);
  await page.getByRole("button", { name: "Confirm", exact: true }).click();

  await expect(page).toHaveURL(/\/account\/orders$/);
  await expect(page.getByRole("link", { name: "Account" }).first()).toBeVisible();
  const user = await testDb().user.findUniqueOrThrow({ where: { email } });
  expect(user.emailVerified).not.toBeNull();
});

test("an unconfirmed account signing in is sent to the code screen", async ({ page }) => {
  const email = `e2e-unverified-${Date.now()}@example.com`;
  await page.goto("/register");
  await page.getByLabel("Full name").fill("Later Confirmer");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("Valour2026");
  await page.getByLabel("Confirm password").fill("Valour2026");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/verify-email/);
  await page.getByRole("button", { name: "Use a different account" }).click();
  await expect(page).toHaveURL(/\/login$/);

  await signIn(page, { email, password: "Valour2026" }, "/account", /\/verify-email\?callbackUrl=%2Faccount$/);
  await page.getByRole("button", { name: "Send a new code" }).click();
  await expect(page.getByText("Wait a minute before asking for another code")).toBeVisible(); // one just went out on sign-in
});

test("registration explains weak and mismatched passwords", async ({ page }) => {
  await page.goto("/register");
  await page.getByLabel("Full name").fill("Short Pw");
  await page.getByLabel("Email").fill("short@example.com");
  await page.getByLabel("Password", { exact: true }).fill("short");
  await page.getByLabel("Confirm password").fill("other");
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page.getByText("Use at least 8 characters")).toBeVisible();
  await expect(page.getByText("Passwords don’t match")).toBeVisible();
  await expect(page.getByLabel("Full name")).toHaveValue("Short Pw");
});

test("wrong password shows a generic error; right password signs in", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(CUSTOMER.email);
  await page.getByLabel("Password", { exact: true }).fill("Wrong-password-1");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  // (Next.js also renders a hidden role="alert" route announcer, so scope to our notice.)
  await expect(page.locator(".notice.bad")).toHaveText("Email or password is incorrect");

  await signIn(page, CUSTOMER);
  await expect(page.getByText(CUSTOMER.email)).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("link", { name: "Sign in" }).first()).toBeVisible();
});

test("the sign-in lasts 10 minutes and every page load extends it", async ({ page, context }) => {
  await signIn(page, CUSTOMER);
  const sessionCookie = async () => (await context.cookies()).find((c) => c.name.endsWith("valour_session"))!;
  const first = await sessionCookie();
  const ttl = first.expires - Date.now() / 1000;
  expect(ttl).toBeGreaterThan(9 * 60);
  expect(ttl).toBeLessThanOrEqual(10 * 60 + 5);

  await page.waitForTimeout(1500);
  await page.goto("/account/orders");
  const second = await sessionCookie();
  expect(second.expires).toBeGreaterThan(first.expires);
  expect(second.value).not.toBe(first.value);

  // Without the cookie (as after 10 idle minutes) the account is closed again.
  await context.clearCookies({ name: first.name });
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login\?callbackUrl=%2Faccount/);
});
