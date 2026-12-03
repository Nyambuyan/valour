import { expect, test } from "@playwright/test";
import { useEnglish } from "./helpers";

test.beforeEach(async ({ context, baseURL }) => {
  await useEnglish(context, baseURL!);
});

test("home page renders the live drop from the database", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Altitude" })).toBeVisible();
  await expect(page.locator("#drop .card")).toHaveCount(4);
  await expect(page.getByRole("timer", { name: "Time until the next drop" })).toBeVisible();
});

test("browse a category, filter, open a product and add it to the bag", async ({ page, isMobile }) => {
  await page.goto("/category/gorpcore");
  await expect(page.getByRole("heading", { level: 1, name: "Gorpcore" })).toBeVisible();
  await expect(page.locator(".pgrid .card")).toHaveCount(4);

  await page.getByRole("group", { name: "Department" }).getByRole("button", { name: "Men", exact: true }).click();
  await expect(page).toHaveURL(/dept=men/);
  await expect(page.locator(".pgrid .card")).toHaveCount(2);

  await page.locator(".pgrid .card").filter({ hasText: "Alpine Shell Jacket" }).getByRole("link", { name: "Alpine Shell Jacket" }).last().click();
  await expect(page).toHaveURL(/\/products\/alpine-shell-jacket/);
  await expect(page.getByRole("heading", { level: 1, name: "Alpine Shell Jacket" })).toBeVisible();

  // Adding without a size asks for one first.
  const add = page.locator(".pbuy .btn").first();
  await add.click();
  await expect(page.getByRole("alert").filter({ hasText: "Choose a size first" })).toBeVisible();

  await page.getByRole("group", { name: "Size" }).getByRole("button", { name: "L", exact: true }).click();
  await expect(add).toContainText("389,000₮");
  await add.click();
  await expect(page.locator(".vtoast")).toContainText("Alpine Shell Jacket");

  if (!isMobile) await expect(page.getByRole("button", { name: "Bag (1)" }).first()).toBeVisible();
  await page.locator(".vtoast").getByRole("button", { name: "View bag" }).click();
  const bag = page.getByRole("complementary", { name: "Shopping bag" });
  await expect(bag).toContainText("Alpine Shell Jacket");
  await expect(bag).toContainText("Graphite · L");
  await expect(bag.locator(".bfoot")).toContainText("389,000₮");
});

test("search tolerates typos and opens the product", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Search" }).click();
  await page.getByRole("searchbox", { name: "Search the store" }).fill("hodie");
  const suggestion = page.locator(".srch-list a").first();
  await expect(suggestion).toContainText("Heavyweight Hoodie");
  await suggestion.click();
  await expect(page).toHaveURL(/\/products\/heavyweight-hoodie/);
});

test("unknown products and categories show the not-found page", async ({ page }) => {
  await page.goto("/products/does-not-exist");
  await expect(page.getByText(/not found|could not be found/i).first()).toBeVisible();
  await page.goto("/category/does-not-exist");
  await expect(page.getByText(/not found|could not be found/i).first()).toBeVisible();
});

test("wishlist asks guests to sign in and brings them back", async ({ page }) => {
  await page.goto("/category/street");
  await page.getByRole("button", { name: "Save to wishlist: Ribbed Beanie" }).click();
  await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fcategory%2Fstreet/);
});
