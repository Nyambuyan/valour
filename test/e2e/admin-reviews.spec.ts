import { expect, test } from "@playwright/test";
import { ADMIN, CUSTOMER, registerAndVerify, signIn, useEnglish } from "./helpers";

test("customers can't open review moderation", async ({ page, context, baseURL }) => {
  await useEnglish(context, baseURL!);
  await page.goto("/admin/reviews");
  await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fadmin%2Freviews/);
  await signIn(page, CUSTOMER);
  const html = await (await page.request.get("/admin/reviews")).text();
  expect(html).not.toContain("waiting for approval");
});

test("a review appears on the product page only after an admin approves it", async ({ browser, baseURL }) => {
  const body = `Soft merino, no itch at all — test ${Date.now()}.`;

  // Customer buys the beanie and reviews it
  const shopper = await browser.newContext();
  await useEnglish(shopper, baseURL!);
  const customer = await shopper.newPage();
  await registerAndVerify(customer, { email: `review-e2e-${Date.now()}@example.com`, name: "Saraa B." });
  await customer.goto("/products/ribbed-beanie");
  await customer.getByRole("group", { name: "Size" }).getByRole("button", { name: "One size", exact: true }).click();
  await customer.locator(".pbuy .btn").first().click();
  await expect(customer.locator(".vtoast")).toContainText("added");
  await customer.goto("/checkout");
  await customer.getByLabel("Mobile number").fill("88112233");
  await customer.getByRole("radio", { name: /Pick up in store/ }).check();
  await customer.getByRole("button", { name: /Place order & pay/ }).click();
  await customer.getByRole("button", { name: "Simulate successful payment" }).click();
  await expect(customer).toHaveURL(/\/orders\/VLR-.*paid=1/);
  await customer.goto("/account/reviews");
  const card = customer.locator(".acc-review").filter({ hasText: "Ribbed Beanie" });
  await card.getByRole("radio", { name: "5" }).click();
  await card.getByLabel("Your review").fill(body);
  await card.getByRole("button", { name: "Submit review" }).click();
  await expect(card.locator(".pill-s")).toHaveText("Awaiting approval");

  // Not on the product page yet
  await customer.goto("/products/ribbed-beanie");
  await expect(customer.getByText(body)).toHaveCount(0);

  // Admin approves it from the waiting queue
  const staff = await browser.newContext();
  await useEnglish(staff, baseURL!);
  const page = await staff.newPage();
  await signIn(page, ADMIN, "/admin/reviews");
  const review = page.locator(".adm-review").filter({ hasText: body });
  await expect(review).toContainText("Saraa B.");
  await expect(review).toContainText("verified purchase");
  await review.getByRole("button", { name: "Approve" }).click();
  await expect(page.locator(".vtoast")).toContainText("Published");
  await expect(page.locator(".adm-review").filter({ hasText: body })).toHaveCount(0); // left the queue

  // Now it's on the product page, with the customer's status updated
  await customer.goto("/products/ribbed-beanie");
  await expect(customer.locator("#reviews")).toContainText(body);
  await expect(customer.locator("#reviews")).toContainText(/based on \d+ reviews/);
  await customer.goto("/account/reviews");
  await expect(customer.locator(".acc-review").filter({ hasText: "Ribbed Beanie" }).locator(".pill-s")).toHaveText("Published");

  // Unpublish: gone from the product page again
  await page.goto("/admin/reviews?status=APPROVED");
  await page.locator(".adm-review").filter({ hasText: body }).getByRole("button", { name: "Unpublish" }).click();
  await expect(page.locator(".vtoast")).toContainText("Hidden");
  await customer.goto("/products/ribbed-beanie");
  await expect(customer.getByText(body)).toHaveCount(0);

  await shopper.close();
  await staff.close();
});
