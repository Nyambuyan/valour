"use client";

import { useSyncExternalStore } from "react";
import { DROP_COPY } from "@/config";
import type { StorefrontDrop } from "@/types";
import { ProductCard } from "../ProductCard";
import { formatDropMoment } from "../product-labels";
import { useStorefront } from "../StorefrontProvider";
import { useStoreActions } from "../useStoreActions";

const pad2 = (n: number) => String(n).padStart(2, "0");
const pad3 = (n: number) => String(n).padStart(3, "0");

/** One-second clock; the server snapshot is null so SSR renders placeholders. */
function subscribeToClock(onTick: () => void) {
  const id = window.setInterval(onTick, 1000);
  return () => window.clearInterval(id);
}
const readClock = () => Math.floor(Date.now() / 1000) * 1000;
const readServerClock = () => null;

/** Live countdown to the next drop. Renders dashes until mounted to avoid hydration drift. */
function Countdown({ drop }: { drop: StorefrontDrop }) {
  const { t } = useStorefront();
  const target = new Date(drop.releaseAt).getTime();
  const now = useSyncExternalStore(subscribeToClock, readClock, readServerClock);

  const left = now === null ? null : Math.max(0, target - now);

  if (left === 0) {
    return (
      <div className="cap" style={{ fontSize: 13 }}>
        <span className="live" />
        Drop {pad3(drop.number)} {t(DROP_COPY.isLive)}
      </div>
    );
  }

  const cell = (value: number | null) => (value === null ? "--" : pad2(value));
  const units = [
    { label: DROP_COPY.days, value: left === null ? null : Math.floor(left / 864e5) },
    { label: DROP_COPY.hours, value: left === null ? null : Math.floor(left / 36e5) % 24 },
    { label: DROP_COPY.minutes, value: left === null ? null : Math.floor(left / 6e4) % 60 },
    { label: DROP_COPY.seconds, value: left === null ? null : Math.floor(left / 1e3) % 60 },
  ];

  return (
    <div className="cdn" role="timer" aria-label={t(DROP_COPY.timerLabel)}>
      {units.map((u, i) => (
        <span key={u.label.en} style={{ display: "contents" }}>
          {i > 0 ? <i>:</i> : null}
          <div>
            <b>{cell(u.value)}</b>
            <span className="mono muted">{t(u.label)}</span>
          </div>
        </span>
      ))}
    </div>
  );
}

/** (01) New drop: lede, the featured row, and the countdown to the next drop. */
export function DropSection() {
  const { t, catalog } = useStorefront();
  const { goToSection, goToShop } = useStoreActions();
  const { liveDrop, nextDrop, products } = catalog;
  const featured = products.filter((p) => p.isFeatured).slice(0, 4);

  return (
    <section id="drop" className="sec">
      <div className="wrap">
        <div className="two">
          <div className="rv">
            <div className="mono eyebrow">{t(DROP_COPY.eyebrow)}</div>
            <h2 className="serif h2">
              Drop {liveDrop ? pad3(liveDrop.number) : ""} —
              <br />
              <em>{liveDrop ? t(liveDrop.name) : ""}</em>
            </h2>
          </div>
          <div className="rv" style={{ alignSelf: "end" }}>
            {liveDrop?.lede ? <p className="serif lede">{t(liveDrop.lede)}</p> : null}
            <button type="button" className="cap lnk" onClick={() => goToShop("all", "all")} style={{ display: "inline-block", marginTop: 26 }}>
              {t(DROP_COPY.viewAll)} ({products.length})
            </button>
          </div>
        </div>

        <div className="row4" style={{ marginTop: 72 }}>
          {featured.map((p, i) => (
            <ProductCard key={p.id} product={p} priority={i < 2} />
          ))}
        </div>

        {nextDrop ? (
          <div className="cd rv">
            <div>
              <div className="mono muted">{t(DROP_COPY.nextDrop)}</div>
              <div className="cap" style={{ marginTop: 10, fontSize: 13 }}>
                {pad3(nextDrop.number)} — {formatDropMoment(nextDrop.releaseAt)}
              </div>
            </div>
            <Countdown drop={nextDrop} />
            <button type="button" className="btn ghost" onClick={() => goToSection("list")}>
              <span>{t(DROP_COPY.notifyMe)}</span>
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}

