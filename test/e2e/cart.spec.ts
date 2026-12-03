import { expect, test, type Page } from "@playwright/test";
import { CUSTOMER, signIn, useEnglish } from "./helpers";

test.beforeEach(async ({ context, baseURL }) => {
  await useEnglish(context, baseURL!);
});

async function addHoodie(page: Page, size = "M") {
  await page.goto("/products/heavyweight-hoodie");
  await page.getByRole("group", { name: "Size" }).getByRole("button", { name: size, exact: true }).click();
  await page.locator(".pbuy .btn").first().click();
  await expect(page.locator(".vtoast")).toContainText("Heavyweight Hoodie");
}

const bag = (page: Page) => page.getByRole("complementary", { name: "Shopping bag" });

async function openBag(page: Page) {
  await page.getByRole("button", { name: /^Bag \(\d+\)$/ }).first().click();
  await expect(bag(page).locator(".btotals")).toBeVisible();
}

test("bag prices come from the server; quantity and promo codes update the total", async ({ page }) => {
  await addHoodie(page);
  await openBag(page);

  const totals = bag(page).locator(".btotals");
  await expect(totals).toContainText("169,000₮");

  await bag(page).getByRole("button", { name: "Increase quantity" }).click();
  await expect(totals.locator(".grand")).toContainText("338,000₮");

  const code = bag(page).getByLabel("Promo code");
  await code.fill("NOT-A-CODE");
  await bag(page).getByRole("button", { name: "Apply" }).click();
  await expect(bag(page).getByRole("alert")).toContainText("That code doesn’t exist");

  await code.fill("welcome10");
  await bag(page).getByRole("button", { name: "Apply" }).click();
  await expect(bag(page).locator(".bcoupon.on")).toContainText("WELCOME10");
  await expect(totals).toContainText("−33,800₮");
  await expect(totals.locator(".grand")).toContainText("304,200₮");

  await bag(page).getByRole("button", { name: "Remove code" }).click();
  await expect(totals.locator(".grand")).toContainText("338,000₮");

  await bag(page).getByRole("button", { name: "Remove" }).click();
  await expect(bag(page)).toContainText("Your bag is empty.");
});

test("a guest bag is kept after signing in, saved to the account, and cleared on sign-out", async ({ page }) => {
  await addHoodie(page, "L");

  await signIn(page, CUSTOMER);
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Bag (1)" }).first()).toBeVisible();

  // Saved server-side: survives losing local storage on this device.
  await page.waitForTimeout(1200); // debounce for the write-through save
  await page.evaluate(() => localStorage.removeItem("valour-cart-items"));
  await page.reload();
  await expect(page.getByRole("button", { name: "Bag (1)" }).first()).toBeVisible();
  await openBag(page);
  await expect(bag(page)).toContainText("Heavyweight Hoodie");
  await expect(bag(page)).toContainText("· L");

  // Signing out clears the bag from this browser.
  await page.goto("/account");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("button", { name: "Bag (0)" }).first()).toBeVisible();
});
