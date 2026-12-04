import { describe, expect, it } from "vitest";
import { emailDeliveryAvailable } from "@/lib/email/send";

describe("email delivery (decides whether sign-up needs an email code)", () => {
  const live = { nodeEnv: "production", appUrl: "https://valour-delta.vercel.app" };

  it("is off on a live site without a Resend key, so new customers aren't stuck", () => {
    expect(emailDeliveryAvailable({ ...live, resendKey: "" })).toBe(false);
  });

  it("turns on by itself once the Resend key is added", () => {
    expect(emailDeliveryAvailable({ ...live, resendKey: "re_test_key" })).toBe(true);
  });

  it("is on for local copies, where emails are printed to the server console", () => {
    expect(emailDeliveryAvailable({ resendKey: "", nodeEnv: "development", appUrl: "http://localhost:3000" })).toBe(true);
    expect(emailDeliveryAvailable({ resendKey: "", nodeEnv: "production", appUrl: "http://localhost:3200" })).toBe(true);
  });
});
