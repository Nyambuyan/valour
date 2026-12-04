import { expect, test, type Page } from "@playwright/test";
import { ADMIN, CUSTOMER, signIn, useEnglish } from "./helpers";

test.beforeEach(async ({ context, baseURL }) => {
  await useEnglish(context, baseURL!);
});

/** A guest buys a beanie for delivery and pays with the test gateway; returns the tracking link. */
async function guestOrder(page: Page) {
  await page.goto("/products/ribbed-beanie");
  await page.getByRole("group", { name: "Size" }).getByRole("button", { name: "One size", exact: true }).click();
  await page.locator(".pbuy .btn").first().click();
  await expect(page.locator(".vtoast")).toContainText("added");
  await page.goto("/checkout");
  await expect(page.getByText("You can check out as a guest.")).toBeVisible();
  await page.getByLabel("Full name").fill("Queue Buyer");
  await page.getByLabel("Email").fill(`queue-${Date.now()}@example.com`);
  await page.getByLabel("Mobile number").fill("88112233");
  await page.getByLabel("District").selectOption("Сүхбаатар");
  await page.getByLabel("Building, entrance, apartment").fill("Peace Avenue 12, apt 34");
  await page.getByRole("button", { name: /Place order & pay/ }).click();
  await page.getByRole("button", { name: "Simulate successful payment" }).click();
  await expect(page).toHaveURL(/\/orders\/VLR-.*paid=1/);
  const url = page.url().replace("&paid=1", "");
  return { url, number: url.match(/VLR-\d{6}-[A-Z0-9]{4}/)![0] };
}

test("customers can't see or use admin orders", async ({ page }) => {
  await page.goto("/admin/orders");
  await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fadmin%2Forders/);
  await signIn(page, CUSTOMER);
  for (const route of ["/admin/orders", "/admin/orders/VLR-000000-AAAA", "/admin/orders/VLR-000000-AAAA/invoice"]) {
    const html = await (await page.request.get(route)).text();
    expect(html, route).not.toContain("to ship");
    expect(html, route).not.toContain("Billed to");
  }
});

test("an admin ships an order and the customer sees the tracking", async ({ browser, baseURL }) => {
  // Customer (own browser context)
  const shopper = await browser.newContext();
  await useEnglish(shopper, baseURL!);
  const customerPage = await shopper.newPage();
  const order = await guestOrder(customerPage);

  // Admin finds it in the "To ship" queue
  const adminContext = await browser.newContext();
  await useEnglish(adminContext, baseURL!);
  const page = await adminContext.newPage();
  await signIn(page, ADMIN, "/admin/orders");
  await page.getByLabel("Search orders").fill(order.number);
  await page.getByRole("button", { name: "Search" }).click();
  await page.getByRole("link", { name: order.number }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Paid");

  await page.getByRole("button", { name: "Start preparing" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Being prepared");

  await page.getByRole("button", { name: "Mark shipped…" }).click();
  await page.getByLabel("Courier (optional)").fill("UB Cab");
  await page.getByLabel("Tracking or car number (optional)").fill("UBC-55501");
  await page.getByRole("button", { name: "Confirm shipped" }).click();
  await expect(page.locator(".vtoast")).toContainText("customer has been emailed");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Shipped");
  await expect(page.locator(".adm-timeline")).toContainText("Shipped with UB Cab · UBC-55501");

  // Invoice
  const invoice = await page.request.get(`/admin/orders/${order.number}/invoice`);
  expect(await invoice.text()).toContain("Billed to");

  // Customer's tracking link now shows it on the way
  await customerPage.goto(order.url);
  const track = customerPage.getByRole("list", { name: "Tracking" });
  await expect(track.locator("li.on")).toHaveCount(4);
  await expect(customerPage.getByText("UB Cab · UBC-55501")).toBeVisible();

  // Delivered
  await page.getByRole("button", { name: "Mark delivered" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Delivered");
  await expect(page.getByText("Nothing to do — this order is closed.")).toBeVisible();

  await shopper.close();
  await adminContext.close();
});

test("an admin cancels a paid order and the stock goes back", async ({ browser, baseURL }) => {
  const shopper = await browser.newContext();
  await useEnglish(shopper, baseURL!);
  const order = await guestOrder(await shopper.newPage());

  const adminContext = await browser.newContext();
  await useEnglish(adminContext, baseURL!);
  const page = await adminContext.newPage();
  await signIn(page, ADMIN, `/admin/orders/${order.number}`);
  await page.getByRole("button", { name: "Cancel order…" }).click();
  await page.getByRole("button", { name: "Confirm cancel" }).click();
  await expect(page.locator(".vtoast")).toContainText("Give a short reason");
  await page.getByLabel("Reason (kept in the order notes)").fill("Customer asked to cancel");
  await page.getByRole("button", { name: "Confirm cancel" }).click();
  await expect(page.locator(".vtoast")).toContainText("Refund");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Cancelled");
  await expect(page.locator(".adm-timeline")).toContainText("stock returned");
  await expect(page.locator(".adm-notes")).toContainText("Customer asked to cancel");

  await shopper.close();
  await adminContext.close();
});
