"use client";

import { useState } from "react";
import { LISTING_COPY } from "@/config";
import { PRICE_BANDS, SORT_OPTIONS, activeFilterCount } from "@/lib/catalog/list-params";
import { cn, formatMnt } from "@/lib/utils";
import type { LocalizedText, ProductListParams, ProductListResult, ProductSort } from "@/types";
import { useStorefront } from "@/components/storefront/StorefrontProvider";
import { useListingNav } from "./ListingNavigation";

const SORT_LABELS: Record<ProductSort, LocalizedText> = {
  newest: LISTING_COPY.sortNewest,
  popular: LISTING_COPY.sortPopular,
  "price-asc": LISTING_COPY.sortPriceAsc,
  "price-desc": LISTING_COPY.sortPriceDesc,
  rating: LISTING_COPY.sortRating,
};

const toggle = (list: string[], value: string) =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

/**
 * Result count, sort, and an expandable filter panel (size, colour, price, stock,
 * rating). Every change rewrites the URL (back to page 1); the server re-renders
 * the grid. Style / gender / type live in ShopNavigation above.
 */
export function ListingControls({
  params,
  facets,
  total,
}: {
  params: ProductListParams;
  facets: ProductListResult["facets"];
  total: number;
}) {
  const { t } = useStorefront();
  const { pending, update } = useListingNav();
  const filterCount = activeFilterCount(params);
  const [open, setOpen] = useState(filterCount > 0);

  const bandLabel = (band: (typeof PRICE_BANDS)[number]) =>
    band.min === null
      ? `${t(LISTING_COPY.under)} ${formatMnt(band.max ?? 0)}`
      : band.max === null
        ? `${formatMnt(band.min)} ${t(LISTING_COPY.over)}`
        : `${formatMnt(band.min)} – ${formatMnt(band.max)}`;

  return (
    <div className={cn("lctl", pending && "is-pending")}>
      <div className="lbar">
        <div className="lbar-r">
          <span className="mono muted" aria-live="polite">
            {total} {t(LISTING_COPY.results)}
          </span>
          <button type="button" className="sub cap" aria-expanded={open} aria-controls="filter-panel" onClick={() => setOpen((o) => !o)}>
            {t(open ? LISTING_COPY.hideFilters : LISTING_COPY.filters)}
            {filterCount ? ` (${filterCount})` : ""}
          </button>
          <label className="lsort">
            <span className="sr">{t(LISTING_COPY.sort)}</span>
            <select className="mono" value={params.sort} onChange={(e) => update({ sort: e.target.value as ProductSort })}>
              {SORT_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {t(SORT_LABELS[s])}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div id="filter-panel" className={cn("acc", open && "on")}>
        <div>
          <div className="fpanel">
            {facets.sizes.length ? (
              <fieldset>
                <legend className="mono muted">{t(LISTING_COPY.size)}</legend>
                <div className="szs">
                  {facets.sizes.map((s) => (
                    <button
                      key={s}
                      type="button"
                      className={cn("sz", params.sizes.includes(s) && "on")}
                      aria-pressed={params.sizes.includes(s)}
                      onClick={() => update({ sizes: toggle(params.sizes, s) })}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </fieldset>
            ) : null}

            {facets.colors.length ? (
              <fieldset>
                <legend className="mono muted">{t(LISTING_COPY.colour)}</legend>
                <div className="fcolors">
                  {facets.colors.map((c) => {
                    const on = params.colors.includes(c.key);
                    return (
                      <button
                        key={c.key}
                        type="button"
                        className={cn("fcolor", on && "on")}
                        aria-pressed={on}
                        onClick={() => update({ colors: toggle(params.colors, c.key) })}
                      >
                        <span className="dot" style={{ backgroundColor: c.hex }} />
                        {t(c.name)}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ) : null}

            <fieldset>
              <legend className="mono muted">{t(LISTING_COPY.price)}</legend>
              <div className="fchips">
                {PRICE_BANDS.map((band) => {
                  const on = params.minPrice === band.min && params.maxPrice === band.max;
                  return (
                    <button
                      key={`${band.min}-${band.max}`}
                      type="button"
                      className={cn("chip", on && "on")}
                      aria-pressed={on}
                      onClick={() => update(on ? { minPrice: null, maxPrice: null } : { minPrice: band.min, maxPrice: band.max })}
                    >
                      {bandLabel(band)}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset>
              <legend className="mono muted">{t(LISTING_COPY.availability)}</legend>
              <div className="fchips">
                <button
                  type="button"
                  className={cn("chip", params.inStock && "on")}
                  aria-pressed={params.inStock}
                  onClick={() => update({ inStock: !params.inStock })}
                >
                  {t(LISTING_COPY.inStock)}
                </button>
                <button
                  type="button"
                  className={cn("chip", params.minRating === 4 && "on")}
                  aria-pressed={params.minRating === 4}
                  onClick={() => update({ minRating: params.minRating === 4 ? null : 4 })}
                >
                  {t(LISTING_COPY.fourUp)}
                </button>
              </div>
            </fieldset>

            {filterCount ? (
              <button
                type="button"
                className="mono lnk"
                style={{ alignSelf: "flex-end" }}
                onClick={() => update({ sizes: [], colors: [], minPrice: null, maxPrice: null, inStock: false, minRating: null })}
              >
                {t(LISTING_COPY.clear)}
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
