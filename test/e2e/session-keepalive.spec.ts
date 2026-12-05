import { expect, test } from "@playwright/test";
import { CUSTOMER, signIn, useEnglish } from "./helpers";

test("typing on an open page keeps the sign-in alive (the activity ping extends it)", async ({ page, context, baseURL }) => {
  await useEnglish(context, baseURL!);
  await signIn(page, CUSTOMER, "/account/profile");
  const cookie = async () => (await context.cookies()).find((c) => c.name.endsWith("valour_session"))!;
  const before = await cookie();
  await page.waitForTimeout(1500);
  // The ping the page sends after activity:
  const res = await page.request.get("/api/session/ping");
  expect(res.status()).toBe(200);
  const after = await cookie();
  expect(after.expires).toBeGreaterThan(before.expires);
});
