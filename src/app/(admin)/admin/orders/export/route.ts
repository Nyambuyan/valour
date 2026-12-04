import { CHECKOUT_COPY } from "@/config";
import { deliveryLabel } from "@/lib/admin/order-display";
import { toCsv } from "@/lib/admin/csv";
import { getServerSession } from "@/lib/auth";
import { ordersForExport, parseRange } from "@/services/admin-stats.service";

const stamp = new Intl.DateTimeFormat("sv-SE", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ulaanbaatar" });

/** Orders placed in ?from=…&to=… (Ulaanbaatar days) as a CSV download. Admins only. */
export async function GET(request: Request) {
  const session = await getServerSession();
  if (!session || session.user.role !== "ADMIN") return new Response("Not found", { status: 404 });

  const url = new URL(request.url);
  const range = parseRange({ from: url.searchParams.get("from"), to: url.searchParams.get("to"), days: url.searchParams.get("days") });
  const orders = await ordersForExport(range);

  const csv = toCsv(
    ["Order", "Placed", "Paid", "Status", "Customer", "Email", "Phone", "Delivery", "City / aimag", "Items", "Pieces", "Subtotal", "Discount", "Coupon", "Delivery fee", "Total", "VAT included"],
    orders.map((o) => {
      const address = (o.shippingAddress ?? {}) as { name?: string; city?: string };
      return [
        o.number,
        stamp.format(o.placedAt),
        o.paidAt ? stamp.format(o.paidAt) : "",
        CHECKOUT_COPY.status[o.status].en,
        address.name ?? "",
        o.email,
        o.phone,
        deliveryLabel(o.deliveryMethod),
        address.city ?? "",
        o.items.map((i) => `${i.productName} (${i.colorName}, ${i.size}) x${i.quantity}`).join("; "),
        o.items.reduce((n, i) => n + i.quantity, 0),
        o.subtotalMnt,
        o.discountMnt,
        o.couponCode ?? "",
        o.shippingMnt,
        o.totalMnt,
        o.taxMnt,
      ];
    }),
  );

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="valour-orders-${range.from}-to-${range.to}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
