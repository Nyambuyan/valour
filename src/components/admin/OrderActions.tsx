"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  addOrderNoteAction,
  cancelOrderAction,
  markDeliveredAction,
  markShippedAction,
  recordBalanceAction,
  startPreparingAction,
  updateTrackingAction,
  type AdminOrderResult,
} from "@/app/(admin)/admin/orders/actions";
import { formatMnt } from "@/lib/utils";
import { toast } from "@/stores";

const ERRORS: Record<string, string> = {
  invalid_status: "This order has changed since you opened it — the page has been refreshed.",
  balance_due: "Record the pre-order balance before shipping.",
  reason_required: "Give a short reason (3+ characters).",
  too_long: "That's too long.",
  required: "Write something first.",
  forbidden: "Only admins can do this.",
  invalid_order: "Unknown order.",
};

interface Props {
  number: string;
  deliveryMethod: string;
  balanceDueMnt: number;
  paidMnt: number;
  shipment: { carrier: string | null; trackingNumber: string | null } | null;
  actions: {
    startPreparing: boolean;
    ship: boolean;
    collect: boolean;
    deliver: boolean;
    editTracking: boolean;
    recordBalance: boolean;
    cancel: boolean;
  };
}

export function OrderActions({ number, balanceDueMnt, paidMnt, shipment, actions }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [panel, setPanel] = useState<"ship" | "tracking" | "cancel" | null>(null);
  const [carrier, setCarrier] = useState(shipment?.carrier ?? "");
  const [tracking, setTracking] = useState(shipment?.trackingNumber ?? "");
  const [reason, setReason] = useState("");
  const [provider, setProvider] = useState<"QPAY" | "SOCIALPAY" | "CASH_ON_DELIVERY">("QPAY");

  const run = (fn: () => Promise<AdminOrderResult>, success: string) =>
    startTransition(async () => {
      const r = await fn();
      if (r.ok) {
        const refund = r.message?.startsWith("refund:") ? Number(r.message.slice(7)) : 0;
        toast.success(refund ? `${success} Refund ${formatMnt(refund)} to the customer from the QPay merchant app.` : success);
        setPanel(null);
      } else {
        toast.error(ERRORS[r.error] ?? "Something went wrong — try again.");
      }
      router.refresh();
    });

  const nothing = !Object.values(actions).some(Boolean);

  return (
    <div className="adm-card adm-actions">
      <h2 className="cap">Next step</h2>
      {nothing ? <p className="mono muted" style={{ margin: 0 }}>Nothing to do — this order is closed.</p> : null}

      {actions.recordBalance ? (
        <div className="adm-act">
          <p style={{ margin: 0 }}>
            Pre-order balance due: <strong>{formatMnt(balanceDueMnt)}</strong>
          </p>
          <div className="adm-bar" style={{ margin: 0 }}>
            <select className="adm-select" aria-label="Paid by" value={provider} onChange={(e) => setProvider(e.target.value as typeof provider)}>
              <option value="QPAY">QPay</option>
              <option value="SOCIALPAY">SocialPay</option>
              <option value="CASH_ON_DELIVERY">Cash / card in store</option>
            </select>
            <button type="button" className="btn ghost sm" disabled={pending} onClick={() => run(() => recordBalanceAction(number, { provider }), "Balance recorded.")}>
              <span>Mark balance paid</span>
            </button>
          </div>
        </div>
      ) : null}

      <div className="adm-bar" style={{ margin: 0 }}>
        {actions.startPreparing ? (
          <button type="button" className="btn sm" disabled={pending} onClick={() => run(() => startPreparingAction(number), "Marked as being prepared.")}>
            <span>Start preparing</span>
          </button>
        ) : null}
        {actions.ship ? (
          <button type="button" className={actions.startPreparing ? "btn ghost sm" : "btn sm"} disabled={pending} onClick={() => setPanel(panel === "ship" ? null : "ship")}>
            <span>Mark shipped…</span>
          </button>
        ) : null}
        {actions.collect ? (
          <button type="button" className="btn ghost sm" disabled={pending} onClick={() => run(() => markDeliveredAction(number), "Marked as collected.")}>
            <span>Mark collected</span>
          </button>
        ) : null}
        {actions.deliver ? (
          <button type="button" className="btn sm" disabled={pending} onClick={() => run(() => markDeliveredAction(number), "Marked as delivered.")}>
            <span>Mark delivered</span>
          </button>
        ) : null}
        {actions.editTracking ? (
          <button type="button" className="btn ghost sm" disabled={pending} onClick={() => setPanel(panel === "tracking" ? null : "tracking")}>
            <span>Edit tracking…</span>
          </button>
        ) : null}
        {actions.cancel ? (
          <button type="button" className="btn ghost sm adm-danger" disabled={pending} onClick={() => setPanel(panel === "cancel" ? null : "cancel")}>
            <span>Cancel order…</span>
          </button>
        ) : null}
      </div>

      {panel === "ship" || panel === "tracking" ? (
        <form
          className="adm-act"
          onSubmit={(e) => {
            e.preventDefault();
            const input = { carrier, trackingNumber: tracking };
            if (panel === "ship") run(() => markShippedAction(number, input), "Marked as shipped — the customer has been emailed.");
            else run(() => updateTrackingAction(number, input), "Tracking updated.");
          }}
        >
          <div className="adm-grid">
            <label className="adm-field">
              <span className="mono muted">Courier (optional)</span>
              <input className="adm-input" value={carrier} onChange={(e) => setCarrier(e.target.value)} maxLength={60} placeholder="e.g. UB Cab, Mongol Post" />
            </label>
            <label className="adm-field">
              <span className="mono muted">Tracking number (optional)</span>
              <input className="adm-input" value={tracking} onChange={(e) => setTracking(e.target.value)} maxLength={80} />
            </label>
          </div>
          {balanceDueMnt > 0 ? <p className="adm-err" style={{ margin: 0 }}>Record the pre-order balance first.</p> : null}
          <button type="submit" className="btn sm" disabled={pending || (panel === "ship" && balanceDueMnt > 0)} style={{ justifySelf: "start" }}>
            <span>{panel === "ship" ? "Confirm shipped" : "Save tracking"}</span>
          </button>
        </form>
      ) : null}

      {panel === "cancel" ? (
        <form
          className="adm-act"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => cancelOrderAction(number, { reason }), "Order cancelled and stock returned.");
          }}
        >
          <label className="adm-field">
            <span className="mono muted">Reason (kept in the order notes)</span>
            <input className="adm-input" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} placeholder="e.g. Customer asked to cancel" />
          </label>
          <p className="mono muted" style={{ margin: 0 }}>
            {paidMnt > 0
              ? `Stock goes back on sale and the customer is emailed. This records a refund of ${formatMnt(paidMnt)} — send the money back from the QPay merchant app yourself.`
              : "Stock goes back on sale and the payment request is closed."}
          </p>
          <button type="submit" className="btn sm adm-danger-solid" disabled={pending} style={{ justifySelf: "start" }}>
            <span>Confirm cancel</span>
          </button>
        </form>
      ) : null}
    </div>
  );
}

export function OrderNoteForm({ number }: { number: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [text, setText] = useState("");
  return (
    <form
      className="adm-act"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const r = await addOrderNoteAction(number, { text });
          if (r.ok) {
            setText("");
            toast.success("Note added.");
            router.refresh();
          } else toast.error(ERRORS[r.error] ?? "Something went wrong — try again.");
        });
      }}
    >
      <label className="adm-field">
        <span className="mono muted">Add an internal note</span>
        <textarea className="adm-textarea" rows={2} value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} />
      </label>
      <button type="submit" className="btn ghost sm" disabled={pending || !text.trim()} style={{ justifySelf: "start" }}>
        <span>Add note</span>
      </button>
    </form>
  );
}
