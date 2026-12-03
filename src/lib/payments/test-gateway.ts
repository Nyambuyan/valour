import "server-only";
import { randomUUID } from "node:crypto";
import type { PaymentGateway } from "./types";

/**
 * Stand-in gateway for development, automated tests and staging demos. It
 * behaves like QPay (invoice → check → paid) but money never moves: an invoice
 * becomes "paid" only through simulateTestPayment(), which the order service
 * exposes in test mode only.
 */
const store = globalThis as unknown as { __valourTestInvoices?: Map<string, { amount: number; paid: boolean }> };
const invoices = (store.__valourTestInvoices ??= new Map());

export const testGateway: PaymentGateway = {
  mode: "test",
  async createInvoice({ orderNumber, amountMnt }) {
    const invoiceId = `test_${randomUUID()}`;
    invoices.set(invoiceId, { amount: amountMnt, paid: false });
    return {
      invoiceId,
      qrText: `VALOUR-TEST:${orderNumber}:${amountMnt}`,
      qrImage: null,
      urls: [],
      raw: { test: true },
    };
  },
  async checkPayment(invoiceId) {
    const invoice = invoices.get(invoiceId);
    const paid = Boolean(invoice?.paid);
    return { paid, paidAmountMnt: paid ? invoice!.amount : 0, paymentId: paid ? `testpay_${invoiceId}` : null, raw: { test: true } };
  },
  async cancelInvoice(invoiceId) {
    invoices.delete(invoiceId);
  },
};

/** Marks a test invoice as paid (test mode only — guarded by the caller). */
export function simulateTestPayment(invoiceId: string): boolean {
  const invoice = invoices.get(invoiceId);
  if (!invoice) return false;
  invoice.paid = true;
  return true;
}
