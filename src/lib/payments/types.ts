/** A payment gateway as the order service sees it. */
export interface PaymentGateway {
  mode: "qpay" | "test";
  createInvoice(input: {
    orderNumber: string;
    amountMnt: number;
    description: string;
    callbackUrl: string;
  }): Promise<GatewayInvoice>;
  /** Asks the gateway (never the browser) whether the invoice is paid. */
  checkPayment(invoiceId: string): Promise<{ paid: boolean; paidAmountMnt: number; paymentId: string | null; raw: unknown }>;
  cancelInvoice(invoiceId: string): Promise<void>;
}

export interface GatewayInvoice {
  invoiceId: string;
  qrText: string;
  /** Base64 PNG (QPay returns one). */
  qrImage: string | null;
  /** Bank-app deep links: Khan Bank, Golomt, TDB, SocialPay… */
  urls: { name: string; description: string; logo: string | null; link: string }[];
  raw: unknown;
}
