import { expect, test } from "@playwright/test";
import { ADMIN, CUSTOMER, signIn, useEnglish } from "./helpers";

test.beforeEach(async ({ context, baseURL }) => {
  await useEnglish(context, baseURL!);
});

test("the dashboard shows sales for a period, with a chart, best sellers and a CSV export", async ({ page }) => {
  await signIn(page, ADMIN, "/admin");
  await expect(page.getByRole("heading", { level: 2, name: "Sales" })).toBeVisible();
  for (const label of ["Sales", "Orders", "Average order", "Cancelled after paying"]) {
    await expect(page.locator(".kpis .adm-card").filter({ hasText: label }).first()).toBeVisible();
  }
  await expect(page.getByRole("list", { name: "Sales by day" }).getByRole("listitem")).toHaveCount(30);

  await page.getByRole("link", { name: "7 days" }).click();
  await expect(page).toHaveURL(/\/admin\?days=7$/);
  await expect(page.getByRole("list", { name: "Sales by day" }).getByRole("listitem")).toHaveCount(7);

  // Custom range
  await page.getByLabel("From", { exact: true }).fill("2026-01-01");
  await page.getByLabel("To", { exact: true }).fill("2026-01-10");
  await page.getByRole("button", { name: "Show" }).click();
  await expect(page).toHaveURL(/from=2026-01-01&to=2026-01-10/);
  await expect(page.getByRole("list", { name: "Sales by day" }).getByRole("listitem")).toHaveCount(10);

  // Hovering a column shows its figures; the table view lists every day.
  await page.getByRole("list", { name: "Sales by day" }).getByRole("listitem").first().hover();
  await expect(page.locator(".chart-tip")).toContainText("1 Jan 2026");
  await page.getByText("Show as a table").click();
  await expect(page.locator(".chart-table tbody tr")).toHaveCount(10);

  // CSV export
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download orders (CSV)" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("valour-orders-2026-01-01-to-2026-01-10.csv");
  const csv = await (await page.request.get("/admin/orders/export?days=90")).text();
  expect(csv.charCodeAt(0)).toBe(0xfeff);
  expect(csv).toContain('"Order","Placed","Paid","Status","Customer"');
});

test("customers can't download the order export", async ({ page }) => {
  await signIn(page, CUSTOMER);
  const res = await page.request.get("/admin/orders/export?days=30");
  expect(res.status()).toBe(404);
  expect(await res.text()).not.toContain("Order");
});
