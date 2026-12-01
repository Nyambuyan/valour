"use client";

import { STORE_COPY } from "@/config";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores";
import type { DepartmentFilter, WardrobeFilter } from "@/stores/ui.store";
import type { LocalizedText } from "@/types";
import { ProductCard } from "../ProductCard";
import { formatDropMoment, matchesFilters } from "../product-labels";
import { useStorefront } from "../StorefrontProvider";

const DEPARTMENTS: { key: DepartmentFilter; label: LocalizedText }[] = [
  { key: "all", label: STORE_COPY.all },
  { key: "men", label: STORE_COPY.men },
  { key: "women", label: STORE_COPY.women },
  { key: "accessories", label: STORE_COPY.accessories },
];

/** (03) The store: wardrobe pill tabs + department underline tabs over a 4-up grid. */
export function StoreGrid() {
  const { t, catalog } = useStorefront();
  const wardrobe = useUiStore((s) => s.wardrobeFilter);
  const department = useUiStore((s) => s.departmentFilter);
  const tick = useUiStore((s) => s.filterTick);
  const setFilters = useUiStore((s) => s.setFilters);

  const wardrobeTabs: { key: WardrobeFilter; label: LocalizedText }[] = [
    { key: "all", label: STORE_COPY.all },
    ...catalog.wardrobes.map((w) => ({ key: w.slug, label: w.name })),
  ];
  const activeIndex = Math.max(0, wardrobeTabs.findIndex((tab) => tab.key === wardrobe));
  const items = catalog.products.filter((p) => matchesFilters(p, wardrobe, department));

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
              aria-label={t(STORE_COPY.wardrobeGroup)}
              style={{ gridTemplateColumns: `repeat(${wardrobeTabs.length}, minmax(0, 1fr))` }}
            >
              <span
                className="pill"
                style={{
                  width: `calc((100% - 8px) / ${wardrobeTabs.length})`,
                  transform: `translateX(${activeIndex * 100}%)`,
                }}
              />
              {wardrobeTabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  className={cn("tab", wardrobe === tab.key && "on")}
                  aria-pressed={wardrobe === tab.key}
                  onClick={() => setFilters({ wardrobe: tab.key })}
                >
                  {t(tab.label)}
                </button>
              ))}
            </div>
            <div className="gfs" role="group" aria-label={t(STORE_COPY.departmentGroup)}>
              {DEPARTMENTS.map((d) => (
                <button
                  key={d.key}
                  type="button"
                  className={cn("gf", department === d.key && "on")}
                  aria-pressed={department === d.key}
                  onClick={() => setFilters({ department: d.key })}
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
