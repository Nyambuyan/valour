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

  await page.getByLabel("Name (English)").fill(name);
  await page.getByLabel("Name (Mongolian)").fill(`Туршилтын ороолт ${stamp}`);
  await page.getByLabel("Description (English)").fill("Created by the end-to-end suite.");
  await page.getByLabel("Description (Mongolian)").fill("Автомат тестээр үүсгэсэн.");
  await expect(page.getByLabel("URL — /products/…")).toHaveValue(slug);
  await page.getByLabel("Style code").fill(`vlr-e2e${stamp}`);
  await expect(page.getByLabel("Style code")).toHaveValue(`VLR-E2E${stamp}`);
  await page.getByLabel("Price (₮)").fill("119000");
  await page.getByLabel("Category").selectOption({ label: "Accessories › Headwear" });
  await page.getByLabel("Wardrobe").selectOption({ label: "Old Money" });

  await page.getByRole("button", { name: "One size" }).click();
  await page.getByRole("button", { name: "+ Add colour" }).click();
  await page.getByLabel("Name (EN)").fill("Rust");
  await page.getByLabel("Name (MN)").fill("Зэв улаан");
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
  await page.goto("/category/old-money");
  await expect(page.getByRole("link", { name }).first()).toBeVisible();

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
