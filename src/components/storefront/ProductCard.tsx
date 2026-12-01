"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { PRODUCT_COPY } from "@/config";
import { cn, formatMnt } from "@/lib/utils";
import type { StorefrontProduct } from "@/types";
import { badgeLabel, departmentLabel, isSoldOut, variantsForColor } from "./product-labels";
import { useStorefront } from "./StorefrontProvider";
import { useStoreActions } from "./useStoreActions";
import { WishlistButton } from "./WishlistButton";

export interface ProductCardProps {
  product: StorefrontProduct;
  priority?: boolean;
}

/** Product page URL, carrying the chosen colour so the page opens on it. */
export function productHref(product: StorefrontProduct, colorKey?: string): string {
  const first = product.colors[0]?.key;
  return colorKey && colorKey !== first ? `/products/${product.slug}?color=${colorKey}` : `/products/${product.slug}`;
}

/**
 * Valour product card: floating garment on a soft radial stage, colour swatches
 * that cross-fade the image, a hover "Quick add" size bar (hidden on touch), and
 * a link to the full product page.
 */
export function ProductCard({ product, priority = false }: ProductCardProps) {
  const { t } = useStorefront();
  const { addToBag } = useStoreActions();
  const [colorId, setColorId] = useState(product.colors[0]?.id ?? "");

  const name = t(product.name);
  const soldOut = isSoldOut(product);
  const badge = soldOut ? PRODUCT_COPY.soldOut : badgeLabel(product);
  const variants = variantsForColor(product, colorId);
  const oneSize = variants.length === 1;
  const color = product.colors.find((c) => c.id === colorId);
  const href = productHref(product, color?.key);

  return (
    <article className="card">
      <div className="cm">
        <Link className="copen" href={href} aria-label={name}>
          <span className="st">
            {product.colors.map((c, i) => (
              <Image
                key={c.id}
                src={c.imageUrl}
                alt=""
                fill
                sizes="(max-width: 760px) 50vw, 25vw"
                unoptimized
                priority={priority && i === 0}
                className={c.id === colorId ? "on" : undefined}
              />
            ))}
          </span>
        </Link>
        {badge ? <span className="badge">{t(badge)}</span> : null}
        <WishlistButton productId={product.id} productName={name} className="cwish" />
        {!soldOut ? (
          <div className={cn("qa", variants.length > 4 && "many")}>
            <b>{t(PRODUCT_COPY.quickAdd)}</b>
            {variants.map((v) => (
              <button
                key={v.id}
                type="button"
                className="qz"
                disabled={!v.available}
                onClick={() => addToBag(product, v.id)}
                aria-label={`${t(PRODUCT_COPY.addToBag)}: ${name}, ${t(PRODUCT_COPY.size_)} ${v.size}`}
              >
                {oneSize ? t(PRODUCT_COPY.add) : v.size}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="cmeta">
        <div className="crow">
          <Link className="cn" href={href}>
            {name}
          </Link>
          <span className="price">{formatMnt(product.priceMnt)}</span>
        </div>
        <div className="crow2">
          <span className="mono muted">
            {product.wardrobe ? t(product.wardrobe.name) : t(product.category.name)} · {t(departmentLabel(product))}
          </span>
          <span style={{ display: "flex", marginRight: -6 }}>
            {product.colors.map((c) => (
              <button
                key={c.id}
                type="button"
                className={cn("sw", c.id === colorId && "on")}
                style={{ backgroundColor: c.hex }}
                aria-label={`${name} — ${t(c.name)}`}
                aria-pressed={c.id === colorId}
                onClick={() => setColorId(c.id)}
              />
            ))}
          </span>
        </div>
      </div>
    </article>
  );
}
