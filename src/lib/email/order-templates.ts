import "server-only";
import type { EmailMessage } from "./send";

/** Order emails. Minimal order shape so both services and tests can call them. */
interface OrderForEmail {
  number: string;
  email: string;
  locale: "MN" | "EN";
  totalMnt: number;
  shippingMnt: number;
  discountMnt: number;
  balanceDueMnt: number;
  deliveryMethod: string;
  items: { productName: string; colorName: string; size: string; quantity: number; lineTotalMnt: number }[];
}

const mnt = (n: number) => `${new Intl.NumberFormat("en-US").format(n)}₮`;
const esc = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

function render(heading: string, intro: string, rows: string[][], totals: string[][], cta: { label: string; url: string }, footnote: string) {
  const tr = (cells: string[], bold = false) =>
    `<tr>${cells.map((c, i) => `<td style="padding:8px 0;${i ? "text-align:right;" : ""}${bold ? "font-weight:600;" : ""}border-bottom:1px solid #e4e4e0">${esc(c)}</td>`).join("")}</tr>`;
  const html = `<!doctype html><html><body style="margin:0;background:#F5F5F3;color:#0E0E0E;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%"><tr><td align="center" style="padding:48px 20px"><table role="presentation" width="100%" style="max-width:560px"><tr><td>
<p style="margin:0 0 36px;font:600 13px/1 Arial;letter-spacing:.32em">VALOUR</p>
<h1 style="margin:0 0 14px;font:400 32px/1.1 Georgia,serif">${esc(heading)}</h1>
<p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#4A4A47">${esc(intro)}</p>
<table role="presentation" width="100%" style="font-size:14px;border-collapse:collapse">${rows.map((r) => tr(r)).join("")}${totals.map((r, i) => tr(r, i === totals.length - 1)).join("")}</table>
<p style="margin:30px 0"><a href="${esc(cta.url)}" style="display:inline-block;padding:16px 30px;border-radius:999px;background:#0E0E0E;color:#F5F5F3;text-decoration:none;font:600 11px/1 Arial;letter-spacing:.16em;text-transform:uppercase">${esc(cta.label)}</a></p>
<p style="margin:0;font:11px/1.7 'Courier New',monospace;color:#6B6B68;text-transform:uppercase;letter-spacing:.06em">${esc(footnote)}<br>Valour® — Ulaanbaatar</p>
</td></tr></table></td></tr></table></body></html>`;
  const text = [heading, "", intro, "", ...rows.map((r) => r.join(" — ")), "", ...totals.map((r) => r.join(": ")), "", `${cta.label}: ${cta.url}`, "", footnote].join("\n");
  return { html, text };
}

/** Customer confirmation; `url` should include the tracking token for guests. */
export function orderConfirmationEmail(order: OrderForEmail, url: string): EmailMessage {
  const mn = order.locale === "MN";
  const rows = order.items.map((i) => [`${i.productName} · ${i.colorName} · ${i.size} × ${i.quantity}`, mnt(i.lineTotalMnt)]);
  const totals = [
    ...(order.discountMnt ? [[mn ? "Хөнгөлөлт" : "Discount", `−${mnt(order.discountMnt)}`]] : []),
    [mn ? "Хүргэлт" : "Delivery", order.shippingMnt ? mnt(order.shippingMnt) : mn ? "Үнэгүй" : "Free"],
    ...(order.balanceDueMnt ? [[mn ? "Үлдэгдэл (илгээхээс өмнө)" : "Balance due before dispatch", mnt(order.balanceDueMnt)]] : []),
    [mn ? "Нийт (НӨАТ орсон)" : "Total (incl. VAT)", mnt(order.totalMnt)],
  ];
  const { html, text } = render(
    mn ? "Захиалга баталгаажлаа." : "Order confirmed.",
    mn ? `Баярлалаа! Таны ${order.number} дугаартай захиалгын төлбөр төлөгдлөө.` : `Thank you — payment for order ${order.number} is complete.`,
    rows,
    totals,
    { label: mn ? "Захиалга харах" : "View your order", url },
    mn ? "Хүргэлтийн мэдээллийг бид тантай холбогдон мэдэгдэнэ." : "We'll message you with delivery updates.",
  );
  return { to: order.email, subject: mn ? `Захиалга ${order.number} баталгаажлаа` : `Order ${order.number} confirmed`, html, text };
}

/** Internal alert to each admin when an order is paid. */
export function adminNewOrderEmail(order: OrderForEmail, to: string, adminUrl: string): EmailMessage {
  const rows = order.items.map((i) => [`${i.productName} · ${i.colorName} · ${i.size} × ${i.quantity}`, mnt(i.lineTotalMnt)]);
  const { html, text } = render(
    `New order ${order.number}`,
    `${order.email} · ${order.deliveryMethod.replace("_", " ").toLowerCase()}`,
    rows,
    [["Total", mnt(order.totalMnt)]],
    { label: "Open admin", url: adminUrl },
    "Admin notification",
  );
  return { to, subject: `New order ${order.number} — ${mnt(order.totalMnt)}`, html, text };
}

/** Sent when an order leaves the store, with the carrier's tracking number if there is one. */
export function orderShippedEmail(
  order: Pick<OrderForEmail, "number" | "email" | "locale" | "items">,
  url: string,
  shipment: { carrier: string | null; trackingNumber: string | null },
): EmailMessage {
  const mn = order.locale === "MN";
  const rows = order.items.map((i) => [`${i.productName} · ${i.colorName} · ${i.size}`, `× ${i.quantity}`]);
  const tracking = shipment.trackingNumber
    ? [[mn ? "Илгээмжийн дугаар" : "Tracking number", [shipment.carrier, shipment.trackingNumber].filter(Boolean).join(" · ")]]
    : shipment.carrier
      ? [[mn ? "Хүргэгч" : "Carrier", shipment.carrier]]
      : [];
  const { html, text } = render(
    mn ? "Захиалга замдаа гарлаа." : "Your order is on its way.",
    mn ? `${order.number} дугаартай захиалгыг илгээлээ.` : `Order ${order.number} has left the store.`,
    rows,
    tracking,
    { label: mn ? "Хүргэлтийг хянах" : "Track your order", url },
    mn ? "Асуулт байвал энэ и-мэйлд хариулна уу." : "Questions? Just reply to this email.",
  );
  return { to: order.email, subject: mn ? `Захиалга ${order.number} илгээгдлээ` : `Order ${order.number} has shipped`, html, text };
}

/** Sent when the store cancels an order; states the refund if money was taken. */
export function orderCancelledEmail(
  order: Pick<OrderForEmail, "number" | "email" | "locale" | "items">,
  url: string,
  refundMnt: number,
): EmailMessage {
  const mn = order.locale === "MN";
  const rows = order.items.map((i) => [`${i.productName} · ${i.colorName} · ${i.size}`, `× ${i.quantity}`]);
  const totals = refundMnt > 0 ? [[mn ? "Буцаан олгох дүн" : "Refund", mnt(refundMnt)]] : [];
  const { html, text } = render(
    mn ? "Захиалга цуцлагдлаа." : "Your order was cancelled.",
    refundMnt > 0
      ? mn
        ? `${order.number} дугаартай захиалгыг цуцалж, төлбөрийг тань буцаан шилжүүлж байна. Банкнаас хамаарч 1–5 ажлын өдөр болно.`
        : `We've cancelled order ${order.number} and are refunding your payment. It can take 1–5 working days to reach your account.`
      : mn
        ? `${order.number} дугаартай захиалга цуцлагдлаа.`
        : `Order ${order.number} has been cancelled.`,
    rows,
    totals,
    { label: mn ? "Захиалга харах" : "View order", url },
    mn ? "Асуулт байвал энэ и-мэйлд хариулна уу." : "Questions? Just reply to this email.",
  );
  return { to: order.email, subject: mn ? `Захиалга ${order.number} цуцлагдлаа` : `Order ${order.number} cancelled`, html, text };
}
