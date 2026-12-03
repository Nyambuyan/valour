import { expect, test } from "@playwright/test";
import { CUSTOMER, signIn, useEnglish } from "./helpers";

test.beforeEach(async ({ context, baseURL }) => {
  await useEnglish(context, baseURL!);
});

test("a new customer can register and lands on their account", async ({ page }) => {
  const email = `e2e-${Date.now()}@example.com`;
  await page.goto("/register");
  await page.getByLabel("Full name").fill("E2E Shopper");
  await page.getByLabel("Email").fill(`  ${email.toUpperCase()}  `); // pasted with spaces + caps
  await page.getByLabel("Password", { exact: true }).fill("Valour2026");
  await page.getByLabel("Confirm password").fill("Valour2026");
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page).toHaveURL(/\/account\?welcome=1/);
  await expect(page.getByText(email)).toBeVisible();
  await expect(page.getByText("Please confirm your email address")).toBeVisible();
  await expect(page.getByRole("link", { name: "Account" }).first()).toBeVisible();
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
