import { expect, test } from "@playwright/test";
import { ADMIN, registerAndVerify, signIn, useEnglish } from "./helpers";

test("the header heart shows saved pieces and opens the wishlist", async ({ page, context, baseURL }) => {
  await useEnglish(context, baseURL!);
  // Guests are asked to sign in first.
  await page.goto("/");
  await page.getByRole("link", { name: "Wishlist", exact: true }).click();
  await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fwishlist/);

  await registerAndVerify(page, { email: `heart-${Date.now()}@example.com` });
  await page.goto("/products/ribbed-beanie");
  await page.getByRole("button", { name: "Save to wishlist: Ribbed Beanie" }).click();
  const heart = page.getByRole("link", { name: "Wishlist (1)" });
  await expect(heart).toBeVisible();
  await heart.click();
  await expect(page).toHaveURL(/\/wishlist$/);
  await expect(page.locator("main")).toContainText("Ribbed Beanie");
});

test("an admin finds a customer, blocks them (signed out, can't sign in) and unblocks", async ({ browser, baseURL }) => {
  const email = `blockme-${Date.now()}@example.com`;
  const shopper = await browser.newContext();
  await useEnglish(shopper, baseURL!);
  const customer = await shopper.newPage();
  await registerAndVerify(customer, { email, name: "Block Me" });

  const staff = await browser.newContext();
  await useEnglish(staff, baseURL!);
  const page = await staff.newPage();
  await signIn(page, ADMIN, "/admin/customers");
  await page.getByLabel("Search customers").fill(email);
  await page.getByRole("button", { name: "Search" }).click();
  await page.getByRole("link", { name: "Block Me" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Block Me");
  await expect(page.locator(".adm-card").filter({ hasText: "Details" })).toContainText(email);

  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Block customer" }).click();
  await expect(page.locator(".vtoast")).toContainText("blocked");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Blocked");

  // The customer is signed out on their next page and can't sign back in.
  await customer.goto("/account");
  await expect(customer).toHaveURL(/\/login/);
  await customer.getByLabel("Email").fill(email);
  await customer.getByLabel("Password", { exact: true }).fill("Valour2026");
  await customer.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(customer.locator(".notice.bad")).toBeVisible();
  await expect(customer).toHaveURL(/\/login/);

  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Unblock customer" }).click();
  await expect(page.locator(".vtoast")).toContainText("unblocked");
  await signIn(customer, { email, password: "Valour2026" });

  await shopper.close();
  await staff.close();
});
