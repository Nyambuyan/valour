import { expect, test } from "@playwright/test";
import { ADMIN, CUSTOMER, pngBytes, signIn, useEnglish } from "./helpers";

test.beforeEach(async ({ context, baseURL }) => {
  await useEnglish(context, baseURL!);
});

test("signed-out visitors are sent to login", async ({ page }) => {
  await page.goto("/admin/products");
  await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fadmin%2Fproducts/);
});

test("customers get a 404 and no admin data is sent to the browser", async ({ page }) => {
  await signIn(page, CUSTOMER);
  for (const route of ["/admin", "/admin/products", "/admin/products/new"]) {
    const response = await page.request.get(route);
    const html = await response.text();
    expect(html, route).not.toContain("VLR-G01-FW26");
    expect(html, route).not.toContain("Active products");
    expect(html, route).not.toContain("Create product");
  }
  const upload = await page.request.post("/api/admin/uploads", {
    multipart: { file: { name: "x.png", mimeType: "image/png", buffer: pngBytes() } },
  });
  expect(upload.status()).toBe(403);
});

test("an admin can create, publish, see on the store, and delete a product", async ({ page }) => {
  const stamp = Date.now().toString().slice(-6);
  const name = `E2E Scarf ${stamp}`;
  const slug = `e2e-scarf-${stamp}`;

  await signIn(page, ADMIN, "/admin/products/new");

  await page.getByLabel("Name", { exact: true }).fill(name);
  await page.getByLabel("Description", { exact: true }).fill("Created by the end-to-end suite.");
  await expect(page.getByLabel("URL — /products/…")).toHaveValue(slug);
  await page.getByLabel("Style code").fill(`vlr-e2e${stamp}`);
  await expect(page.getByLabel("Style code")).toHaveValue(`VLR-E2E${stamp}`);
  await page.getByLabel("Price (₮)").fill("119000");
  await page.getByRole("combobox", { name: "Style", exact: true }).selectOption({ label: "Old Money" });
  await page.getByLabel("Type (subcategory)").selectOption({ label: "Knitwear" });
  await page.getByLabel("Men / Women").selectOption("WOMEN");

  await page.getByRole("button", { name: "One size" }).click();
  await page.getByRole("button", { name: "+ Add colour" }).click();
  await page.getByLabel("Colour name").fill("Rust");
  await expect(page.getByLabel("Key (SKU part)")).toHaveValue("rust");

  await page.locator('.adm-color input[type="file"]').setInputFiles({ name: "scarf.png", mimeType: "image/png", buffer: pngBytes() });
  await expect(page.locator(".adm-color .adm-img img")).toHaveAttribute("src", /^\/uploads\/[0-9a-f-]{36}\.png(\?w=\d+)?$/);

  await page.getByLabel("Rust One size stock").fill("12");
  await page.getByLabel("Status").selectOption("ACTIVE");
  await page.getByRole("button", { name: "Create product" }).click();

  await expect(page).toHaveURL(/\/admin\/products\/c[a-z0-9]+$/);
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();

  // Visible on the storefront straight away (cache refreshed on save).
  await page.goto(`/products/${slug}`);
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  await expect(page.locator(".pinfo")).toContainText("119,000₮");
  await page.goto("/products?style=old-money&gender=women&type=knitwear");
  await expect(page.getByRole("link", { name }).first()).toBeVisible();
  await page.goto("/products?style=old-money&gender=men");
  await expect(page.getByRole("link", { name })).toHaveCount(0);

  // Delete it again.
  await page.goto("/admin/products");
  await page.getByPlaceholder("Search name, style code or SKU").fill(`VLR-E2E${stamp}`);
  await page.getByRole("button", { name: "Filter" }).click();
  await page.getByRole("link", { name: "Edit" }).click();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete product" }).click();
  await expect(page).toHaveURL(/\/admin\/products$/);
  await page.goto(`/products/${slug}`);
  await expect(page.getByText(/not found|could not be found/i).first()).toBeVisible();
});

test("the editor blocks saving an incomplete product", async ({ page }) => {
  await signIn(page, ADMIN, "/admin/products/new");
  await page.getByRole("button", { name: "Create product" }).click();
  await expect(page.locator(".vtoast")).toContainText("Fix the highlighted fields");
  await expect(page.locator(".adm-err").first()).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/products\/new$/);
});

test("an admin manages styles and types, and the shop navigation follows", async ({ page }) => {
  const stamp = Date.now().toString().slice(-6);
  const styleName = `Coast ${stamp}`;

  await signIn(page, ADMIN, "/admin/styles");
  await page.getByRole("button", { name: "+ New style" }).click();
  await page.getByLabel("Name (e.g. Old Money)").fill(styleName);
  await expect(page.getByLabel("URL — /products?style=…")).toHaveValue(`coast-${stamp}`);
  await page.getByRole("button", { name: "Add style" }).click();

  const card = page.locator(".adm-style").filter({ hasText: styleName });
  await expect(card).toBeVisible();
  await card.getByLabel("New type name").fill("Linen Shirt");
  await card.getByRole("button", { name: "Add type" }).click();
  await expect(card.locator(".adm-sub-name")).toContainText("Linen Shirt");

  // New styles go last; moving up swaps it with the one above.
  const styles = page.locator(".adm-style");
  const count = await styles.count();
  await expect(styles.nth(count - 1)).toContainText(styleName);
  await card.locator(".adm-style-head").getByRole("button", { name: "Move up" }).click();
  await expect(styles.nth(count - 2)).toContainText(styleName);

  await page.goto(`/products?style=coast-${stamp}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`${styleName} (0)`);
  await expect(page.locator("#listing-sidebar").getByRole("group", { name: "Product type" }).getByRole("button", { name: "Linen Shirt" })).toBeVisible();
  await expect(page.getByText("Nothing matches those filters.")).toBeVisible();

  // Hidden styles leave the shop navigation.
  await page.goto("/admin/styles");
  await card.locator(".adm-style-head").getByRole("button", { name: "Hide", exact: true }).click();
  await expect(card).toContainText("Hidden");
  await page.goto("/products");
  await expect(page.getByRole("navigation", { name: "Style category" }).getByRole("button", { name: styleName })).toHaveCount(0);

  // Delete it again.
  await page.goto("/admin/styles");
  page.once("dialog", (dialog) => dialog.accept());
  await card.locator(".adm-style-head").getByRole("button", { name: "Delete" }).click();
  await expect(card).toHaveCount(0);
});
