"use client";

import { useState } from "react";
import { DELIVERY_OPTIONS, FAQ_COPY } from "@/config";
import { cn, formatMnt } from "@/lib/utils";
import type { LocalizedText } from "@/types";
import { useStorefront } from "../StorefrontProvider";

/**
 * (05) Terms & FAQ — the store's terms as short answers in the site's accordion style. Delivery
 * answers are built from the checkout's delivery options, so prices and times
 * here always match what checkout charges.
 */
export function FaqSection() {
  const { t } = useStorefront();
  const [open, setOpen] = useState(0);

  const countryside = DELIVERY_OPTIONS.find((o) => o.method === "COUNTRYSIDE");
  const items: { q: LocalizedText; a: string[] }[] = [
    { q: FAQ_COPY.preorderQ, a: [t(FAQ_COPY.preorderA)] },
    { q: FAQ_COPY.paymentQ, a: [t(FAQ_COPY.paymentA)] },
    {
      q: FAQ_COPY.countrysideQ,
      a: [`${t(FAQ_COPY.countrysideA)}${countryside ? ` ${formatMnt(countryside.priceMnt)}.` : ""}`],
    },
    {
      q: FAQ_COPY.deliveryQ,
      a: DELIVERY_OPTIONS.map((o) => `${t(o.label)} — ${o.priceMnt ? formatMnt(o.priceMnt) : t(FAQ_COPY.free)} · ${t(o.eta)}`),
    },
    { q: FAQ_COPY.returnsQ, a: [t(FAQ_COPY.returnsA)] },
  ];

  return (
    <section id="faq" className="sec faq" style={{ paddingTop: 40, paddingBottom: 40 }}>
      <div className="wrap faq-grid">
        <div className="mono eyebrow">{t(FAQ_COPY.eyebrow)}</div>
        <div className="accs" style={{ marginTop: 0 }}>
          {items.map((item, i) => {
            const on = open === i;
            const id = `faq-${i}`;
            return (
              <div className="acc-i" key={item.q.en}>
                <button
                  type="button"
                  className={cn("acc-h faq-q", on && "on")}
                  aria-expanded={on}
                  aria-controls={id}
                  onClick={() => setOpen(on ? -1 : i)}
                >
                  <span>{t(item.q)}</span>
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                    <path d="M6 1v10M1 6h10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                  </svg>
                </button>
                <div id={id} role="region" className={cn("acc", on && "on")}>
                  <div>
                    <div className="faq-a">
                      {item.a.map((line) => (
                        <p key={line}>{line}</p>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
