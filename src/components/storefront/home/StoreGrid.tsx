"use client";

import { STORE_COPY } from "@/config";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores";
import type { GenderTab } from "@/stores/ui.store";
import type { LocalizedText } from "@/types";
import { ProductCard } from "../ProductCard";
import { formatDropMoment, matchesFilters } from "../product-labels";
import { useStorefront } from "../StorefrontProvider";

const GENDERS: { key: GenderTab; label: LocalizedText }[] = [
  { key: "all", label: STORE_COPY.all },
  { key: "men", label: STORE_COPY.men },
  { key: "women", label: STORE_COPY.women },
];

/** (02) The store: style pill tabs + men / women underline tabs over a 4-up grid. */
export function StoreGrid() {
  const { t, catalog } = useStorefront();
  const storedStyle = useUiStore((s) => s.styleFilter);
  const gender = useUiStore((s) => s.genderFilter);
  const tick = useUiStore((s) => s.filterTick);
  const setFilters = useUiStore((s) => s.setFilters);

  const styleTabs: { key: string; label: string }[] = [
    { key: "all", label: t(STORE_COPY.all) },
    ...catalog.styles.map((s) => ({ key: s.slug, label: s.name })),
  ];
  // A style hidden since it was picked falls back to "all".
  const style = styleTabs.some((tab) => tab.key === storedStyle) ? storedStyle : "all";
  const activeIndex = Math.max(0, styleTabs.findIndex((tab) => tab.key === style));
  const items = catalog.products.filter((p) => matchesFilters(p, style, gender));

  return (
    <section id="shop" className="sec" style={{ paddingTop: 40 }}>
      <div className="wrap">
        <div className="shead rv">
          <div>
            <div className="mono eyebrow">{t(STORE_COPY.eyebrow)}</div>
            <h2 className="serif h2 md" style={{ marginTop: 18 }}>
              {t(STORE_COPY.title)} <span className="mono count-sup">({items.length})</span>
            </h2>
          </div>
          <div className="filters">
            <div
              className="tabs"
              role="group"
              aria-label={t(STORE_COPY.styleGroup)}
              style={{ gridTemplateColumns: `repeat(${styleTabs.length}, minmax(0, 1fr))` }}
            >
              <span
                className="pill"
                style={{
                  width: `calc((100% - 8px) / ${styleTabs.length})`,
                  transform: `translateX(${activeIndex * 100}%)`,
                }}
              />
              {styleTabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  className={cn("tab", style === tab.key && "on")}
                  aria-pressed={style === tab.key}
                  onClick={() => setFilters({ style: tab.key })}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="gfs" role="group" aria-label={t(STORE_COPY.genderGroup)}>
              {GENDERS.map((d) => (
                <button
                  key={d.key}
                  type="button"
                  className={cn("gf", gender === d.key && "on")}
                  aria-pressed={gender === d.key}
                  onClick={() => setFilters({ gender: d.key })}
                >
                  {t(d.label)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Alternating class replays the cards' entrance animation on each filter change. */}
        <div className={cn("pgrid g4", `t${tick % 2}`)} style={{ marginTop: 48 }}>
          {items.map((p) => (
            <ProductCard key={`${p.id}-${tick}`} product={p} />
          ))}
        </div>

        {items.length === 0 ? (
          <div style={{ padding: "80px 0", textAlign: "center" }}>
            <p className="serif" style={{ margin: 0, fontSize: 34 }}>
              {t(STORE_COPY.emptyTitle)}
            </p>
            {catalog.nextDrop ? (
              <p className="mono muted" style={{ margin: "12px 0 0" }}>
                {t(STORE_COPY.emptyBody)} {formatDropMoment(catalog.nextDrop.releaseAt)}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
