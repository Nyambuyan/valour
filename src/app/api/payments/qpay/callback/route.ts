import { connection, type NextRequest } from "next/server";
import { verifyCallbackSignature } from "@/lib/payments";
import { confirmPayment } from "@/services/order.service";

/**
 * QPay calls this when an invoice is paid. The URL carries our HMAC of the
 * payment id; even so, nothing in the request is trusted — confirmPayment()
 * asks QPay directly before marking the order paid.
 */
async function handle(request: NextRequest) {
  await connection();
  const paymentId = request.nextUrl.searchParams.get("payment") ?? "";
  const sig = request.nextUrl.searchParams.get("sig") ?? "";
  if (!/^c[a-z0-9]{20,32}$/.test(paymentId) || !verifyCallbackSignature(paymentId, sig)) {
    return new Response("Forbidden", { status: 403 });
  }
  try {
    const status = await confirmPayment(paymentId);
    return Response.json({ ok: true, status });
  } catch (error) {
    console.error("[qpay] callback failed", error);
    return new Response("Error", { status: 500 });
  }
}

export const GET = handle;
export const POST = handle;
