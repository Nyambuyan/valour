import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { clientEnv } from "@/config";
import { getServerEnv } from "@/config/env.server";
import { createQPayGateway } from "./qpay";
import { testGateway } from "./test-gateway";
import type { PaymentGateway } from "./types";

export type { GatewayInvoice, PaymentGateway } from "./types";
export { simulateTestPayment } from "./test-gateway";

function isLocalApp(): boolean {
  const host = new URL(clientEnv.NEXT_PUBLIC_APP_URL).hostname;
  return host === "localhost" || host === "127.0.0.1" || host.endsWith(".localhost");
}

/**
 * Test payments are allowed locally, in non-production builds, or where the
 * operator explicitly set PAYMENTS_TEST_MODE=true (staging demos). Never on a
 * real deployment by default.
 */
export function testPaymentsAllowed(): boolean {
  const env = getServerEnv();
  if (env.PAYMENTS_TEST_MODE === "false") return false;
  return env.PAYMENTS_TEST_MODE === "true" || env.NODE_ENV !== "production" || isLocalApp();
}

/**
 * The active gateway: QPay when its credentials are configured, the test
 * gateway when allowed, otherwise null (checkout shows "payments unavailable").
 */
export function getPaymentGateway(): PaymentGateway | null {
  const env = getServerEnv();
  if (env.QPAY_USERNAME && env.QPAY_PASSWORD && env.QPAY_INVOICE_CODE) {
    return createQPayGateway({
      baseUrl: env.QPAY_BASE_URL,
      username: env.QPAY_USERNAME,
      password: env.QPAY_PASSWORD,
      invoiceCode: env.QPAY_INVOICE_CODE,
    });
  }
  return testPaymentsAllowed() ? testGateway : null;
}

/**
 * Callback URLs carry an HMAC of the payment id so random requests can't
 * trigger checks. The callback is still never trusted: the order service always
 * re-asks the gateway before marking anything paid.
 */
export function callbackSignature(paymentId: string): string {
  const env = getServerEnv();
  return createHmac("sha256", env.QPAY_WEBHOOK_SECRET || env.AUTH_SECRET).update(paymentId).digest("hex").slice(0, 32);
}

export function verifyCallbackSignature(paymentId: string, signature: string): boolean {
  const expected = Buffer.from(callbackSignature(paymentId));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
