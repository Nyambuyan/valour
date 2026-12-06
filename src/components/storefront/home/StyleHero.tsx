"use client";

import Image from "next/image";
import Link from "next/link";
import { HOME_COPY } from "@/config";
import { cn } from "@/lib/utils";
import { useStorefront } from "../StorefrontProvider";

/** The home page always features this many styles (hero panels and rows), however many exist. */
export const HOME_STYLES = 3;

/**
 * Home hero: three full-height photo panels — the first three active styles in
 * admin order (reorder in Admin → Styles to choose them). Style name across the
 * middle, description and piece count at the bottom; each opens that style's page.
 */
export function StyleHero() {
  const { t, catalog } = useStorefront();
  const styles = catalog.styles.slice(0, HOME_STYLES);
  if (styles.length === 0) return null;

  return (
    <section className="shero" aria-label={t(HOME_COPY.heroLabel)}>
      {styles.map((s, i) => (
        <Link key={s.slug} href={`/products?style=${s.slug}`} className={cn("shp", `shp-v${i % 3}`)}>
          {s.imageUrl ? (
            <Image className="shp-img" src={s.imageUrl} alt="" fill priority={i < 3} sizes={`(max-width: 760px) 100vw, ${Math.ceil(100 / styles.length)}vw`} />
          ) : null}
          <span className="shp-shade" aria-hidden="true" />
          <span className="shp-mid">
            <span className="shp-name">{s.name}</span>
            <span className="shp-cta cap" aria-hidden="true">
              {t(HOME_COPY.shopNow)}
            </span>
          </span>
          <span className="shp-foot">
            <span className="mono">
              {String(i + 1).padStart(2, "0")}
              {s.description ? ` — ${s.description}` : ""}
            </span>
            <span className="mono shp-count">
              {s.productCount} {t(HOME_COPY.pieces)}
            </span>
          </span>
        </Link>
      ))}
    </section>
  );
}
