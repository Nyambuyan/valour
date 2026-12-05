import { expect, test } from "@playwright/test";
import { useEnglish } from "./helpers";

test.beforeEach(async ({ context, baseURL }) => {
  await useEnglish(context, baseURL!);
});

test("home page renders the live drop from the database", async ({ page }) => {
  await page.goto("/");
  // English only: no language switch, and the page says so.
  await expect(page.getByRole("group", { name: /language/i })).toHaveCount(0);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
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

test("footer: shop categories, help and contact; help opens the terms & FAQ", async ({ page }) => {
  await page.goto("/products");
  const footer = page.locator("footer.ft");
  const columns = footer.locator(".fcols > div");
  await expect(columns).toHaveCount(3);
  await expect(columns.nth(0)).toContainText("Gorpcore");
  await expect(columns.nth(0)).toContainText("Accessories");
  await expect(columns.nth(0)).not.toContainText("New drop");
  await expect(columns.nth(1)).not.toContainText("Size guide");
  await expect(columns.nth(2).getByRole("link", { name: "Instagram" })).toHaveAttribute("href", "https://www.instagram.com/valour.mn/");
  await expect(columns.nth(2).getByRole("link", { name: "Facebook" })).toHaveCount(0); // hidden until there's a page

  await columns.nth(1).getByRole("button", { name: "Delivery" }).click();
  await expect(page).toHaveURL(/\/#faq$/);
  const faq = page.locator("#faq");
  await faq.getByRole("button", { name: "When is my order confirmed?" }).click();
  await expect(faq).toContainText("paid in full (100%)");
  await faq.getByRole("button", { name: "How much is delivery and how long does it take?" }).click();
  await expect(faq).toContainText("Countryside — 15,000₮ · Sent on a bus or car to your aimag");
  await faq.getByRole("button", { name: "Can I return an item?" }).click();
  await expect(faq).toContainText(/all sales are final/i);
  // The drop-list signup was removed.
  await expect(page.locator("#list")).toHaveCount(0);
});

test("pre-order pieces say they arrive in 7–10 days and are paid in full", async ({ page }) => {
  await page.goto("/products/cropped-down-puffer");
  await expect(page.getByText("Pre-order — arrives in 7–10 days. Your order is confirmed once it's paid in full.")).toBeVisible();
  await expect(page.getByText(/deposit/i)).toHaveCount(0);
});
