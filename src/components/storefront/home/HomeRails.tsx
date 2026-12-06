"use client";

import { HOME_COPY } from "@/config";
import { useStorefront } from "../StorefrontProvider";
import { ProductRail } from "./ProductRail";
import { HOME_STYLES } from "./StyleHero";

const RAIL_LIMIT = 12;

/**
 * Featured pieces, then one row for each of the three hero styles (admin order). Featured falls
 * back to the newest pieces when nothing is marked "Feature on the home page".
 */
export function HomeRails() {
  const { t, catalog } = useStorefront();
  const featured = catalog.products.filter((p) => p.isFeatured);

  return (
    <>
      <ProductRail
        id="featured"
        title={t(HOME_COPY.featured)}
        products={(featured.length ? featured : catalog.products).slice(0, RAIL_LIMIT)}
        viewAll={{ href: "/products", count: catalog.products.length }}
      />
      {catalog.styles.slice(0, HOME_STYLES).map((s) => {
        const items = catalog.products.filter((p) => p.style?.slug === s.slug);
        return (
          <ProductRail
            key={s.slug}
            id={`style-${s.slug}`}
            title={s.name}
            products={items.slice(0, RAIL_LIMIT)}
            viewAll={{ href: `/products?style=${s.slug}`, count: items.length }}
          />
        );
      })}
    </>
  );
}
