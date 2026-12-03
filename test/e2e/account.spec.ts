import { expect, test, type Page } from "@playwright/test";
import { useEnglish } from "./helpers";

test.beforeEach(async ({ context, baseURL }) => {
  await useEnglish(context, baseURL!);
});

async function register(page: Page) {
  const email = `account-${Date.now()}-${Math.floor(Math.random() * 1e4)}@example.com`;
  await page.goto("/register");
  await page.getByLabel("Full name").fill("Account Shopper");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("Valour2026");
  await page.getByLabel("Confirm password").fill("Valour2026");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/account(\?welcome=1)?$/);
  return email;
}

test("account pages need a session", async ({ page }) => {
  for (const path of ["/account/orders", "/account/addresses", "/account/reviews", "/account/profile"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login\?callbackUrl=/);
    expect(decodeURIComponent(new URL(page.url()).searchParams.get("callbackUrl") ?? "")).toBe(path);
  }
});

test("save, edit, default and delete addresses", async ({ page }) => {
  await register(page);
  await page.getByRole("link", { name: "Addresses" }).click();
  await expect(page.getByText("No saved addresses yet.", { exact: false })).toBeVisible();

  await page.getByRole("button", { name: "+ Add address" }).click();
  await page.getByRole("button", { name: "Save", exact: true }).click(); // nothing filled in
  await expect(page.getByText("Enter an 8-digit mobile number")).toBeVisible();

  await page.getByLabel("Recipient name").fill("Account Shopper");
  await page.getByLabel("Mobile number").fill("99112233");
  await page.getByLabel("District").selectOption("Баянгол");
  await page.getByLabel("Khoroo").fill("3");
  await page.getByLabel("Building, entrance, apartment").fill("Building 14, apt 21");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  const first = page.locator(".acc-address").filter({ hasText: "Building 14, apt 21" });
  await expect(first.locator(".pill-s")).toHaveText("Default");

  // A second address, then make it the default
  await page.getByRole("button", { name: "+ Add address" }).click();
  await page.getByLabel("Recipient name").fill("Office");
  await page.getByLabel("Mobile number").fill("88112233");
  await page.getByLabel("District").selectOption("Хан-Уул");
  await page.getByLabel("Building, entrance, apartment").fill("Tower B, floor 9");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  const second = page.locator(".acc-address").filter({ hasText: "Tower B, floor 9" });
  await second.getByRole("button", { name: "Make default" }).click();
  await expect(second.locator(".pill-s")).toHaveText("Default");
  await expect(first.locator(".pill-s")).toHaveCount(0);

  // Delete the default: the other becomes default
  page.once("dialog", (d) => d.accept());
  await second.getByRole("button", { name: "Delete" }).click();
  await expect(second).toHaveCount(0);
  await expect(first.locator(".pill-s")).toHaveText("Default");

  await page.reload();
  await expect(page.locator(".acc-address")).toHaveCount(1);
});

test("update profile; a wrong current password is refused", async ({ page }) => {
  const email = await register(page);
  await page.goto("/account/profile");
  await expect(page.getByLabel(/^Email/)).toHaveValue(email);
  await page.getByLabel("Full name").fill("Renamed Shopper");
  await page.getByLabel("Mobile number").fill("9911 4455");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.locator(".vtoast")).toContainText("Saved");
  await page.reload();
  await expect(page.getByLabel("Full name")).toHaveValue("Renamed Shopper");
  await expect(page.getByLabel("Mobile number")).toHaveValue("99114455");

  await page.getByLabel("Current password").fill("NotMyPass1");
  await page.getByLabel(/^New password/).fill("Valour2027");
  await page.getByLabel("Confirm new password").fill("Valour2027");
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText("Current password is incorrect").first()).toBeVisible();

  // The right one works and keeps this browser signed in
  await page.getByLabel("Current password").fill("Valour2026");
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.locator(".vtoast")).toContainText("Password changed");
  await page.goto("/account/profile");
  await expect(page).toHaveURL(/\/account\/profile$/);
});

test("track a paid order, request a return and review the piece", async ({ page }) => {
  const email = await register(page);
  await page.goto("/products/ribbed-beanie");
  await page.getByRole("group", { name: "Size" }).getByRole("button", { name: "One size", exact: true }).click();
  await page.locator(".pbuy .btn").first().click();
  await expect(page.locator(".vtoast")).toContainText("added");
  await page.goto("/checkout");
  await expect(page.getByLabel("Email")).toHaveValue(email); // form loaded with the account details
  await page.getByLabel("Mobile number").fill("88112233");
  await page.getByRole("radio", { name: /Pick up in store/ }).check();
  await page.getByRole("button", { name: /Place order & pay/ }).click();
  await page.getByRole("button", { name: "Simulate successful payment" }).click();
  await expect(page).toHaveURL(/\/orders\/VLR-.*paid=1/);
  const number = page.url().match(/VLR-\d{6}-[A-Z0-9]{4}/)![0];

  // Orders tab → order page with tracking
  await page.goto("/account/orders");
  await page.getByRole("link", { name: new RegExp(number) }).click();
  await expect(page).toHaveURL(new RegExp(`/orders/${number}$`));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Thank you — your order is confirmed.");
  const track = page.getByRole("list", { name: "Tracking" });
  await expect(track.locator("li.on")).toHaveCount(2); // placed + paid
  await expect(track.locator("li").nth(4)).not.toHaveClass(/on/);

  // Return request
  await page.getByRole("button", { name: "Request return" }).click();
  await expect(page.getByText("Select at least one item")).toBeVisible();
  await page.getByLabel(/Qty — Ribbed Beanie/).selectOption("1");
  await page.getByLabel("Reason (size, fit, fault…)").fill("Wrong colour for my coat.");
  await page.getByRole("button", { name: "Request return" }).click();
  await expect(page.locator(".vtoast")).toContainText("Request sent");
  await expect(page.locator(".acc-returns li").first()).toContainText("Requested");
  await expect(page.getByText("You already have an open request for this order.")).toBeVisible();

  // Review from the account
  await page.goto("/account");
  await expect(page.getByText("Waiting for your review: 1")).toBeVisible();
  await page.getByRole("link", { name: "Write reviews" }).click();
  const card = page.locator(".acc-review").filter({ hasText: "Ribbed Beanie" });
  await card.getByRole("radio", { name: "5" }).click();
  await card.getByLabel("Your review").fill("Soft, warm and doesn't itch.");
  await card.getByRole("button", { name: "Submit review" }).click();
  await expect(page.locator(".vtoast")).toContainText("approved");
  await expect(card.locator(".pill-s")).toHaveText("Awaiting approval");
});
