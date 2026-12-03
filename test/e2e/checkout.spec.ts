import { expect, test, type Page } from "@playwright/test";
import { useEnglish } from "./helpers";

test.beforeEach(async ({ context, baseURL }) => {
  await useEnglish(context, baseURL!);
});

async function addToBag(page: Page, slug: string, size: string) {
  await page.goto(`/products/${slug}`);
  await page.getByRole("group", { name: "Size" }).getByRole("button", { name: size, exact: true }).click();
  await page.locator(".pbuy .btn").first().click();
  await expect(page.locator(".vtoast")).toContainText("added");
}

async function payWithTestGateway(page: Page) {
  await expect(page).toHaveURL(/\/checkout\/pay\/VLR-\d{6}-[A-Z0-9]{4}/);
  await expect(page.locator(".pay .notice")).toHaveText("TEST MODE — no real money is taken.");
  await page.getByRole("button", { name: "Simulate successful payment" }).click();
  await expect(page).toHaveURL(/\/orders\/VLR-\d{6}-[A-Z0-9]{4}.*paid=1/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Thank you — your order is confirmed.");
}

test("sign up → add to cart → checkout → pay → order appears in the account", async ({ page }) => {
  const email = `journey-${Date.now()}@example.com`;

  // Sign up
  await page.goto("/register");
  await page.getByLabel("Full name").fill("Journey Shopper");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("Valour2026");
  await page.getByLabel("Confirm password").fill("Valour2026");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/account/);

  // Add to cart, with a promo code
  await addToBag(page, "cable-knit-crewneck", "M");
  await page.getByRole("button", { name: /^Bag \(1\)$/ }).first().click();
  const bag = page.getByRole("complementary", { name: "Shopping bag" });
  await bag.getByLabel("Promo code").fill("WELCOME10");
  await bag.getByRole("button", { name: "Apply" }).click();
  await expect(bag.locator(".bcoupon.on")).toContainText("WELCOME10");
  await bag.getByRole("button", { name: "Checkout" }).click();

  // Checkout: name/email prefilled from the account
  await expect(page).toHaveURL(/\/checkout$/);
  await expect(page.getByLabel("Email")).toHaveValue(email);
  await page.getByLabel("Mobile number").fill("9911 2233");
  await page.getByLabel("District").selectOption("Сүхбаатар");
  await page.getByLabel("Khoroo").fill("1");
  await page.getByLabel("Building, entrance, apartment").fill("Peace Avenue 12, entrance 2, apt 34");

  // 249,000 − 24,900 (WELCOME10) = 224,100 → UB standard delivery is free
  const summary = page.locator(".co-card");
  await expect(summary).toContainText("−24,900₮");
  await expect(summary.locator(".grand").first()).toContainText("224,100₮");
  await expect(summary).toContainText("Free");
  await page.getByRole("button", { name: /Place order & pay/ }).click();

  await payWithTestGateway(page);
  await expect(page.getByText(email)).toBeVisible();
  await expect(page.locator(".co-side .co-card")).toContainText("Cable Knit Crewneck");
  const orderNumber = (await page.url().match(/VLR-\d{6}-[A-Z0-9]{4}/))![0];

  // Bag emptied; order appears in the account with its status
  await expect(page.getByRole("button", { name: "Bag (0)" }).first()).toBeVisible();
  await page.goto("/account");
  const row = page.locator(".acc-orders li").filter({ hasText: orderNumber });
  await expect(row).toContainText("Cable Knit Crewneck");
  await expect(row.locator(".pill-s")).toHaveText("Paid");
});

test("a guest can order for store pickup and track it from the link", async ({ page }) => {
  await addToBag(page, "ribbed-beanie", "One size");
  await page.goto("/checkout");
  await expect(page.getByText("You can check out as a guest.")).toBeVisible();

  await page.getByLabel("Full name").fill("Guest Buyer");
  await page.getByLabel("Email").fill(`guest-${Date.now()}@example.com`);
  await page.getByLabel("Mobile number").fill("88112233");
  await page.getByRole("radio", { name: /Pick up in store/ }).check();
  await expect(page.getByText(/Valour store — Ulaanbaatar/)).toBeVisible();

  // 59,000 + free pickup
  await expect(page.locator(".co-card .grand").first()).toContainText("59,000₮");
  await page.getByRole("button", { name: /Place order & pay/ }).click();
  await payWithTestGateway(page);

  // The tracking link works without an account…
  const trackingUrl = page.url().replace("&paid=1", "");
  await page.context().clearCookies();
  await useEnglish(page.context(), new URL(trackingUrl).origin);
  await page.goto(trackingUrl);
  await expect(page.locator(".pill-s")).toHaveText("Paid");
  // …but not without its token.
  await page.goto(trackingUrl.split("?")[0]);
  await expect(page.getByText(/not found|could not be found/i).first()).toBeVisible();
});

test("checkout explains missing details instead of placing the order", async ({ page }) => {
  await addToBag(page, "boxy-logo-tee", "L");
  await page.goto("/checkout");
  await page.getByRole("button", { name: /Place order & pay/ }).click();
  await expect(page.getByText("Enter an 8-digit mobile number")).toBeVisible();
  await expect(page).toHaveURL(/\/checkout$/);
});
