"use client";

import { useEffect, useState, type ReactNode } from "react";
import { LISTING_COPY } from "@/config";
import { PRICE_BANDS, SORT_OPTIONS, activeFilterCount } from "@/lib/catalog/list-params";
import { cn, formatMnt } from "@/lib/utils";
import type { LocalizedText, ProductListParams, ProductListResult, ProductSort, StorefrontStyle } from "@/types";
import { useStorefront } from "@/components/storefront/StorefrontProvider";
import { useListingNav } from "./ListingNavigation";

/**
 * Shop listing layout in the style of big sportswear stores (Nike / Adidas):
 * a bar with the title and count, "Hide filters" and "Sort by"; a filter
 * sidebar on the left (style → type, then gender, price, size, colour,
 * availability); the product grid on the right. On phones the sidebar opens as
 * a full-screen panel and the style's types sit in a row under the title.
 * Every choice is kept in the URL (see ListingNavProvider).
 */

const SORT_LABELS: Record<ProductSort, LocalizedText> = {
  newest: LISTING_COPY.sortNewest,
  popular: LISTING_COPY.sortPopular,
  "price-asc": LISTING_COPY.sortPriceAsc,
  "price-desc": LISTING_COPY.sortPriceDesc,
  rating: LISTING_COPY.sortRating,
};

const toggle = (list: string[], value: string) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

/** One collapsible sidebar group (open by default). */
function Group({ title, children, defaultOpen = true }: { title: string; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={cn("lgrp", open && "on")}>
      <button type="button" className="lgrp-h" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span>{title}</span>
        <svg width="12" height="8" viewBox="0 0 12 8" fill="none" aria-hidden="true">
          <path d="M1 1.5l5 5 5-5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open ? <div className="lgrp-b">{children}</div> : null}
    </div>
  );
}

/** A tick-box row: role="checkbox" or "radio" so screen readers say which. */
function Check({ on, onClick, children, radio }: { on: boolean; onClick: () => void; children: ReactNode; radio?: boolean }) {
  return (
    <button type="button" role={radio ? "radio" : "checkbox"} aria-checked={on} className={cn("lchk", radio && "radio", on && "on")} onClick={onClick}>
      <span className="lchk-box" aria-hidden="true" />
      <span>{children}</span>
    </button>
  );
}

function Sidebar({ styles, facets }: { styles: StorefrontStyle[]; facets: ProductListResult["facets"] }) {
  const { t } = useStorefront();
  const { params, update } = useListingNav();
  const style = styles.find((s) => s.slug === params.style) ?? null;
  const filterCount = activeFilterCount(params) + (params.gender ? 1 : 0);

  const bandLabel = (band: (typeof PRICE_BANDS)[number]) =>
    band.min === null
      ? `${t(LISTING_COPY.under)} ${formatMnt(band.max ?? 0)}`
      : band.max === null
        ? `${formatMnt(band.min)} ${t(LISTING_COPY.over)}`
        : `${formatMnt(band.min)} – ${formatMnt(band.max)}`;

  return (
    <>
      {/* Styles, with the chosen style's types under it. */}
      <nav className="lcats" aria-label={t(LISTING_COPY.styleLabel)}>
        <button type="button" className={cn("lcat", !style && "on")} aria-current={!style ? "true" : undefined} onClick={() => update({ style: null, type: null })}>
          {t(LISTING_COPY.allTitle)}
        </button>
        {styles.map((s) => {
          const on = style?.slug === s.slug;
          return (
            <div key={s.slug}>
              <button type="button" className={cn("lcat", on && "on")} aria-current={on && !params.type ? "true" : undefined} onClick={() => update({ style: s.slug, type: null })}>
                {s.name}
              </button>
              {on && s.subcategories.length ? (
                <div className="lsubs" role="group" aria-label={t(LISTING_COPY.typeLabel)}>
                  {s.subcategories.map((sub) => (
                    <button
                      key={sub.slug}
                      type="button"
                      className={cn("lsub", params.type === sub.slug && "on")}
                      aria-current={params.type === sub.slug ? "true" : undefined}
                      onClick={() => update({ type: params.type === sub.slug ? null : sub.slug })}
                    >
                      {sub.name}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          );
        })}
      </nav>

      {filterCount ? (
        <button
          type="button"
          className="mono lnk lclear"
          onClick={() => update({ gender: null, sizes: [], colors: [], minPrice: null, maxPrice: null, inStock: false, minRating: null })}
        >
          {t(LISTING_COPY.clear)} ({filterCount})
        </button>
      ) : null}

      <Group title={t(LISTING_COPY.genderLabel)}>
        <div role="radiogroup" aria-label={t(LISTING_COPY.genderLabel)}>
          <Check radio on={params.gender === null} onClick={() => update({ gender: null })}>
            {t(LISTING_COPY.all)}
          </Check>
          <Check radio on={params.gender === "men"} onClick={() => update({ gender: "men" })}>
            {t(LISTING_COPY.men)}
          </Check>
          <Check radio on={params.gender === "women"} onClick={() => update({ gender: "women" })}>
            {t(LISTING_COPY.women)}
          </Check>
        </div>
      </Group>

      <Group title={t(LISTING_COPY.price)}>
        {PRICE_BANDS.map((band) => {
          const on = params.minPrice === band.min && params.maxPrice === band.max;
          return (
            <Check
              key={`${band.min}-${band.max}`}
              on={on}
              onClick={() => update(on ? { minPrice: null, maxPrice: null } : { minPrice: band.min, maxPrice: band.max })}
            >
              {bandLabel(band)}
            </Check>
          );
        })}
      </Group>

      {facets.sizes.length ? (
        <Group title={t(LISTING_COPY.size)}>
          <div className="lsizes">
            {facets.sizes.map((s) => (
              <button
                key={s}
                type="button"
                className={cn("lsize", params.sizes.includes(s) && "on")}
                aria-pressed={params.sizes.includes(s)}
                onClick={() => update({ sizes: toggle(params.sizes, s) })}
              >
                {s}
              </button>
            ))}
          </div>
        </Group>
      ) : null}

      {facets.colors.length ? (
        <Group title={t(LISTING_COPY.colour)}>
          <div className="lcolors">
            {facets.colors.map((c) => {
              const on = params.colors.includes(c.key);
              return (
                <button key={c.key} type="button" className={cn("lcolor", on && "on")} aria-pressed={on} onClick={() => update({ colors: toggle(params.colors, c.key) })}>
                  <span className="dot" style={{ backgroundColor: c.hex }} />
                  <span>{t(c.name)}</span>
                </button>
              );
            })}
          </div>
        </Group>
      ) : null}

      <Group title={t(LISTING_COPY.availability)}>
        <Check on={params.inStock} onClick={() => update({ inStock: !params.inStock })}>
          {t(LISTING_COPY.inStock)}
        </Check>
        <Check on={params.minRating === 4} onClick={() => update({ minRating: params.minRating === 4 ? null : 4 })}>
          {t(LISTING_COPY.fourUp)}
        </Check>
      </Group>
    </>
  );
}

export function ListingLayout({
  styles,
  facets,
  total,
  children,
}: {
  styles: StorefrontStyle[];
  facets: ProductListResult["facets"];
  total: number;
  children: ReactNode;
}) {
  const { t } = useStorefront();
  const { params, pending, update } = useListingNav();
  const style = styles.find((s) => s.slug === params.style) ?? null;
  const filterCount = activeFilterCount(params) + (params.gender ? 1 : 0);
  // Desktop: sidebar shown unless hidden. Phones: a full-screen panel.
  const [sidebar, setSidebar] = useState(true);
  const [drawer, setDrawer] = useState(false);

  useEffect(() => {
    if (!drawer) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawer(false);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [drawer]);

  const title = style?.name ?? t(LISTING_COPY.allTitle);

  return (
    <>
      <div className="lhead">
        <h1 className="lh-title">
          {title} <span className="lh-count">({total})</span>
        </h1>
        <div className="lh-ctl">
          <button type="button" className="lh-btn hide-m" aria-expanded={sidebar} aria-controls="listing-sidebar" onClick={() => setSidebar((s) => !s)}>
            {t(sidebar ? LISTING_COPY.hideFilters : LISTING_COPY.showFilters)}
            <svg width="18" height="14" viewBox="0 0 18 14" fill="none" aria-hidden="true">
              <path d="M1 3h10M15 3h2M1 11h3M8 11h9" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
              <circle cx="13" cy="3" r="2" stroke="currentColor" strokeWidth="1.3" />
              <circle cx="6" cy="11" r="2" stroke="currentColor" strokeWidth="1.3" />
            </svg>
          </button>
          <button type="button" className="lh-btn show-m" aria-expanded={drawer} aria-controls="listing-drawer" onClick={() => setDrawer(true)}>
            {t(LISTING_COPY.filters)}
            {filterCount ? ` (${filterCount})` : ""}
          </button>
          <label className="lh-sort">
            <span className="hide-m">{t(LISTING_COPY.sortBy)}</span>
            <select value={params.sort} aria-label={t(LISTING_COPY.sortBy)} onChange={(e) => update({ sort: e.target.value as ProductSort })}>
              {SORT_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {t(SORT_LABELS[s])}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Phones: styles and the chosen style's types as one scrolling row. */}
      <div className="lchips show-m" role="group" aria-label={t(LISTING_COPY.styleLabel)}>
        {style
          ? [
              <button key="__all" type="button" className={cn("lchip", !params.type && "on")} onClick={() => update({ type: null })}>
                {t(LISTING_COPY.all)}
              </button>,
              ...style.subcategories.map((sub) => (
                <button key={sub.slug} type="button" className={cn("lchip", params.type === sub.slug && "on")} onClick={() => update({ type: sub.slug })}>
                  {sub.name}
                </button>
              )),
            ]
          : styles.map((s) => (
              <button key={s.slug} type="button" className="lchip" onClick={() => update({ style: s.slug })}>
                {s.name}
              </button>
            ))}
      </div>

      <div className={cn("lbody", !sidebar && "no-side")}>
        <aside id="listing-sidebar" className="lside hide-m" aria-label={t(LISTING_COPY.filters)} hidden={!sidebar}>
          <Sidebar styles={styles} facets={facets} />
        </aside>
        <div className="lmain">{children}</div>
      </div>

      {drawer ? (
        <div id="listing-drawer" className="ldrawer" role="dialog" aria-modal="true" aria-label={t(LISTING_COPY.filters)}>
          <div className="ldrawer-h">
            <span className="cap">{t(LISTING_COPY.filters)}</span>
            <button type="button" className="xbtn" aria-label={t(LISTING_COPY.close)} onClick={() => setDrawer(false)}>
              ×
            </button>
          </div>
          <div className="ldrawer-b">
            <Sidebar styles={styles} facets={facets} />
          </div>
          <div className="ldrawer-f">
            <button type="button" className="btn" style={{ width: "100%" }} onClick={() => setDrawer(false)}>
              <span>
                {pending ? t(LISTING_COPY.loading) : `${t(LISTING_COPY.showResults)} (${total})`}
              </span>
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
