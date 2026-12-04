"use client";

import { useMemo, useState } from "react";
import { formatMnt } from "@/lib/utils";

/**
 * Admin sales charts. Single-series, so one ink colour and no legend (the card
 * title names the measure); thin columns with 4px rounded tops on a hairline
 * grid; hover or focus a column for its exact figures; every chart also has a
 * table view.
 */

const shortDay = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const longDay = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const dayDate = (day: string) => new Date(`${day}T00:00:00Z`);

/** 0 / 50K / 100K … with a clean step. */
function niceTicks(max: number, count = 4): number[] {
  if (max <= 0) return [0];
  const rough = max / count;
  const pow = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= rough) ?? 10 * pow;
  const top = Math.ceil(max / step) * step;
  return Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
}

const compact = (n: number) => (n >= 1_000_000 ? `${+(n / 1_000_000).toFixed(1)}M` : n >= 10_000 ? `${Math.round(n / 1000)}K` : n.toLocaleString("en-US"));

interface Point {
  key: string;
  label: string;
  detail: string;
  salesMnt: number;
  orders: number;
}

/** Days → points; past ~3 months, whole weeks so columns stay readable. */
function toPoints(days: { day: string; salesMnt: number; orders: number }[]): Point[] {
  if (days.length <= 92) {
    return days.map((d) => ({ key: d.day, label: shortDay.format(dayDate(d.day)), detail: longDay.format(dayDate(d.day)), salesMnt: d.salesMnt, orders: d.orders }));
  }
  const weeks: Point[] = [];
  for (let i = 0; i < days.length; i += 7) {
    const chunk = days.slice(i, i + 7);
    const first = chunk[0].day;
    const last = chunk[chunk.length - 1].day;
    weeks.push({
      key: first,
      label: shortDay.format(dayDate(first)),
      detail: `${shortDay.format(dayDate(first))} – ${shortDay.format(dayDate(last))}`,
      salesMnt: chunk.reduce((n, d) => n + d.salesMnt, 0),
      orders: chunk.reduce((n, d) => n + d.orders, 0),
    });
  }
  return weeks;
}

export function DailySalesChart({ days }: { days: { day: string; salesMnt: number; orders: number }[] }) {
  const points = useMemo(() => toPoints(days), [days]);
  const weekly = days.length > 92;
  const max = Math.max(0, ...points.map((p) => p.salesMnt));
  const ticks = niceTicks(max);
  const top = ticks[ticks.length - 1] || 1;
  const [active, setActive] = useState<number | null>(null);
  // Label the first, middle and last columns only — the tooltip and table carry the rest.
  const labelled = new Set([0, Math.floor((points.length - 1) / 2), points.length - 1]);

  return (
    <figure className="chart" style={{ margin: 0 }}>
      <div className="chart-plot" onMouseLeave={() => setActive(null)}>
        <div className="chart-grid" aria-hidden>
          {ticks.map((t) => (
            <div key={t} className="chart-gridline" style={{ bottom: `${(t / top) * 100}%` }}>
              <span className="mono">{compact(t)}</span>
            </div>
          ))}
        </div>
        <div className="chart-cols" role="list" aria-label={weekly ? "Sales by week" : "Sales by day"}>
          {points.map((p, i) => (
            <div
              key={p.key}
              role="listitem"
              className="chart-slot"
              tabIndex={0}
              aria-label={`${p.detail}: ${formatMnt(p.salesMnt)}, ${p.orders} ${p.orders === 1 ? "order" : "orders"}`}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
            >
              <span className={active === i ? "chart-col on" : "chart-col"} style={{ height: p.salesMnt ? `max(2px, ${(p.salesMnt / top) * 100}%)` : 0 }} />
              {active === i ? (
                <span className="chart-tip" style={i > points.length * 0.6 ? { right: "calc(100% + 6px)" } : { left: "calc(100% + 6px)" }}>
                  <span className="mono muted">{p.detail}</span>
                  <strong>{formatMnt(p.salesMnt)}</strong>
                  <span className="mono muted">
                    {p.orders} {p.orders === 1 ? "order" : "orders"}
                  </span>
                </span>
              ) : null}
            </div>
          ))}
        </div>
      </div>
      <div className="chart-x mono muted" aria-hidden>
        {points.map((p, i) => (
          <span key={p.key}>{labelled.has(i) ? p.label : ""}</span>
        ))}
      </div>
      <details className="chart-table">
        <summary className="mono">Show as a table</summary>
        <table className="adm-table">
          <thead>
            <tr>
              <th className="mono">{weekly ? "Week" : "Day"}</th>
              <th className="mono">Orders</th>
              <th className="mono">Sales</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.key}>
                <td>{p.detail}</td>
                <td className="tabular-price">{p.orders}</td>
                <td className="tabular-price">{formatMnt(p.salesMnt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

/** Ranked horizontal bars with the value at each bar's tip. */
export function RankedBars({ rows, empty }: { rows: { key: string; label: string; salesMnt: number; pieces: number; href?: string }[]; empty: string }) {
  if (!rows.length) return <p className="mono muted" style={{ margin: 0 }}>{empty}</p>;
  const max = Math.max(...rows.map((r) => r.salesMnt), 1);
  return (
    <ol className="hbars">
      {rows.map((r) => (
        <li key={r.key}>
          <span className="hbars-label">
            {r.href ? (
              <a className="lnk" href={r.href}>
                {r.label}
              </a>
            ) : (
              r.label
            )}
            <span className="mono muted"> · {r.pieces} pcs</span>
          </span>
          <span className="hbars-track">
            <span className="hbars-bar" style={{ width: `${(r.salesMnt / max) * 100}%` }} />
            <span className="hbars-value tabular-price">{formatMnt(r.salesMnt)}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
