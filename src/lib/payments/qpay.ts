import "server-only";
import type { GatewayInvoice, PaymentGateway } from "./types";

/**
 * QPay merchant API v2 client.
 *   POST /auth/token      (Basic auth) → bearer token
 *   POST /invoice         → invoice id, QR, bank-app links
 *   POST /payment/check   → payments made against an invoice
 *   DELETE /invoice/{id}  → cancel
 */
interface QPayConfig {
  baseUrl: string;
  username: string;
  password: string;
  invoiceCode: string;
}

let cachedToken: { value: string; expiresAt: number } | null = null;

export function createQPayGateway(config: QPayConfig): PaymentGateway {
  const base = config.baseUrl.replace(/\/+$/, "");

  async function token(): Promise<string> {
    if (cachedToken && cachedToken.expiresAt > Date.now()) return cachedToken.value;
    const res = await fetch(`${base}/auth/token`, {
      method: "POST",
      headers: { Authorization: `Basic ${Buffer.from(`${config.username}:${config.password}`).toString("base64")}` },
    });
    if (!res.ok) throw new Error(`QPay auth failed (${res.status})`);
    const body = (await res.json()) as { access_token?: string; expires_in?: number };
    if (!body.access_token) throw new Error("QPay auth returned no token");
    // expires_in may be a TTL in seconds or an epoch timestamp; refresh well before either.
    const ttlMs = body.expires_in && body.expires_in < 10_000_000 ? body.expires_in * 1000 : 50 * 60 * 1000;
    cachedToken = { value: body.access_token, expiresAt: Date.now() + Math.max(60_000, ttlMs - 60_000) };
    return body.access_token;
  }

  async function call<T>(path: string, init: RequestInit): Promise<T> {
    const res = await fetch(`${base}${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${await token()}`, "Content-Type": "application/json", ...init.headers },
    });
    if (res.status === 401) cachedToken = null;
    if (!res.ok) throw new Error(`QPay ${init.method ?? "GET"} ${path} failed (${res.status})`);
    return (res.status === 204 ? null : await res.json()) as T;
  }

  return {
    mode: "qpay",
    async createInvoice({ orderNumber, amountMnt, description, callbackUrl }): Promise<GatewayInvoice> {
      const body = await call<{
        invoice_id: string;
        qr_text: string;
        qr_image?: string;
        urls?: { name: string; description: string; logo?: string; link: string }[];
      }>("/invoice", {
        method: "POST",
        body: JSON.stringify({
          invoice_code: config.invoiceCode,
          sender_invoice_no: orderNumber,
          invoice_receiver_code: "terminal",
          invoice_description: description,
          amount: amountMnt,
          callback_url: callbackUrl,
        }),
      });
      return {
        invoiceId: body.invoice_id,
        qrText: body.qr_text,
        qrImage: body.qr_image ?? null,
        urls: (body.urls ?? []).map((u) => ({ name: u.name, description: u.description, logo: u.logo ?? null, link: u.link })),
        raw: body,
      };
    },
    async checkPayment(invoiceId) {
      const body = await call<{
        count: number;
        paid_amount?: number;
        rows?: { payment_id: string; payment_status: string; payment_amount: number | string }[];
      }>("/payment/check", {
        method: "POST",
        body: JSON.stringify({ object_type: "INVOICE", object_id: invoiceId, offset: { page_number: 1, page_limit: 100 } }),
      });
      const paidRows = (body.rows ?? []).filter((r) => r.payment_status === "PAID");
      const paidAmountMnt = paidRows.reduce((sum, r) => sum + Number(r.payment_amount), 0);
      return { paid: paidRows.length > 0, paidAmountMnt, paymentId: paidRows[0]?.payment_id ?? null, raw: body };
    },
    async cancelInvoice(invoiceId) {
      await call(`/invoice/${encodeURIComponent(invoiceId)}`, { method: "DELETE" });
    },
  };
}
