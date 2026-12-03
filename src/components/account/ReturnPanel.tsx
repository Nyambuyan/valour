"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { requestReturnAction } from "@/app/(shop)/account/actions";
import { useStorefront } from "@/components/storefront/StorefrontProvider";
import { ACCOUNT_COPY, accountError } from "@/config";
import { formatMnt } from "@/lib/utils";
import { toast } from "@/stores";
import type { ReturnEligibility } from "@/services/account.service";

interface Props {
  orderNumber: string;
  items: { id: string; name: string; size: string; quantity: number; unitPriceMnt: number }[];
  eligibility: ReturnEligibility;
  requests: { id: string; status: keyof typeof ACCOUNT_COPY.returnStatus; reason: string; refundMnt: number | null; createdAt: string }[];
}

export function ReturnPanel({ orderNumber, items, eligibility, requests }: Props) {
  const { t, locale } = useStorefront();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [qty, setQty] = useState<Record<string, number>>({});
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const fmt = new Intl.DateTimeFormat(locale === "mn" ? "mn-MN" : "en-GB", { dateStyle: "medium", timeZone: "Asia/Ulaanbaatar" });

  const submit = () =>
    startTransition(async () => {
      const lines = Object.entries(qty)
        .filter(([, q]) => q > 0)
        .map(([orderItemId, quantity]) => ({ orderItemId, quantity }));
      const result = await requestReturnAction({ orderNumber, items: lines, reason });
      if (result.ok) {
        setErrors({});
        setQty({});
        setReason("");
        toast.success(t(ACCOUNT_COPY.returnSent));
        router.refresh();
        return;
      }
      setErrors(result.fieldErrors ?? {});
      toast.error(accountError(result.error, locale) ?? "");
    });

  return (
    <div className="co-step">
      <h2 className="cap" style={{ margin: "0 0 12px" }}>
        {t(ACCOUNT_COPY.returnTitle)}
      </h2>

      {requests.length > 0 ? (
        <div style={{ marginBottom: 18 }}>
          <p className="mono muted" style={{ margin: "0 0 8px" }}>
            {t(ACCOUNT_COPY.returnRequests)}
          </p>
          <ul className="acc-returns">
            {requests.map((r) => (
              <li key={r.id}>
                <span className="mono muted">{fmt.format(new Date(r.createdAt))}</span>
                <span style={{ flex: 1 }}>{t(ACCOUNT_COPY.returnStatus[r.status])}</span>
                {r.refundMnt ? <span className="price">{formatMnt(r.refundMnt)}</span> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {!eligibility.allowed ? (
        <p className="mono muted" style={{ margin: 0 }}>
          {t(ACCOUNT_COPY.returnClosed[eligibility.reason ?? "not_purchased"])}
        </p>
      ) : (
        <form
          className="auth-form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <p className="mono muted" style={{ margin: 0 }}>
            {t(ACCOUNT_COPY.returnIntro)}
            {eligibility.deadline ? ` ${t(ACCOUNT_COPY.returnDeadline)} ${fmt.format(new Date(eligibility.deadline))}.` : ""}
          </p>
          <ul className="acc-returns">
            {items.map((i) => (
              <li key={i.id}>
                <span style={{ flex: 1, minWidth: 0 }}>
                  {i.name} <span className="mono muted">· {i.size}</span>
                </span>
                <label className="mono muted" style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  {t(ACCOUNT_COPY.returnQty)}
                  <select
                    className="fin"
                    style={{ width: 72 }}
                    aria-label={`${t(ACCOUNT_COPY.returnQty)} — ${i.name} ${i.size}`}
                    value={qty[i.id] ?? 0}
                    onChange={(e) => setQty((prev) => ({ ...prev, [i.id]: Number(e.target.value) }))}
                  >
                    {Array.from({ length: i.quantity + 1 }, (_, n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
              </li>
            ))}
          </ul>
          {errors.items ? <span className="mono err">{accountError(errors.items, locale)}</span> : null}
          <label className="fld">
            <span className="mono muted">{t(ACCOUNT_COPY.returnReason)}</span>
            <textarea className="fin" rows={3} value={reason} maxLength={1000} onChange={(e) => setReason(e.target.value)} style={{ height: "auto", paddingTop: 10 }} />
            {errors.reason ? <span className="mono err">{accountError(errors.reason, locale)}</span> : null}
          </label>
          <button type="submit" className="btn ghost" disabled={pending} style={{ justifySelf: "start" }}>
            <span>{pending ? t(ACCOUNT_COPY.saving) : t(ACCOUNT_COPY.returnSubmit)}</span>
          </button>
        </form>
      )}
    </div>
  );
}
