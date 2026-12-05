"use client";

import { Fragment } from "react";
import { useStorefront } from "../StorefrontProvider";

/** Type treatments cycle through the styles, as in the design. */
const LOOKS = ["bw", "bs", "bo"] as const;

/** Oversized band of the store's style names (from admin), above the style tiles. */
export function TypeMarquee() {
  const { catalog } = useStorefront();
  const names = catalog.styles.map((s) => s.name);
  if (names.length === 0) return null;
  // Repeat short lists so the band is always wider than the screen.
  const row = Array.from({ length: Math.max(1, Math.ceil(6 / names.length)) }, () => names).flat();

  return (
    <div
      aria-hidden="true"
      style={{
        overflow: "hidden",
        padding: "30px 0",
        borderTop: "1px solid rgba(14,14,14,.08)",
        borderBottom: "1px solid rgba(14,14,14,.08)",
      }}
    >
      <div className="mq2">
        {[0, 1].map((n) => (
          <Fragment key={n}>
            {row.map((name, i) => (
              <Fragment key={i}>
                <span className={LOOKS[i % LOOKS.length]}>{name}</span>
                <span className="bd" />
              </Fragment>
            ))}
          </Fragment>
        ))}
      </div>
    </div>
  );
}
