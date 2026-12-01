"use client";

import Image from "next/image";
import { useState } from "react";
import { PRODUCT_COPY } from "@/config";
import { cn, formatMnt } from "@/lib/utils";
import { useUiStore } from "@/stores";
import type { StorefrontProduct } from "@/types";
import { badgeLabel, departmentLabel, isSoldOut, variantsForColor } from "./product-labels";
import { useStorefront } from "./StorefrontProvider";
import { useStoreActions } from "./useStoreActions";

export interface ProductCardProps {
  product: StorefrontProduct;
  priority?: boolean;
}

/**
 * Valour product card: floating garment on a soft radial stage, colour swatches
 * that cross-fade the image, and a hover "Quick add" size bar (hidden on touch).
 */
export function ProductCard({ product, priority = false }: ProductCardProps) {
  const { t } = useStorefront();
  const { addToBag } = useStoreActions();
  const openQuickView = useUiStore((s) => s.openQuickView);
  const [colorId, setColorId] = useState(product.colors[0]?.id ?? "");

  const name = t(product.name);
  const soldOut = isSoldOut(product);
  const badge = soldOut ? PRODUCT_COPY.soldOut : badgeLabel(product);
  const variants = variantsForColor(product, colorId);
  const oneSize = variants.length === 1;
  const open = () => openQuickView(product.id, colorId);

  return (
    <article className="card">
      <div className="cm">
        <button type="button" className="copen" onClick={open} aria-label={`${t(PRODUCT_COPY.quickView)}: ${name}`}>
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
        </button>
        {badge ? <span className="badge">{t(badge)}</span> : null}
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
          <button type="button" className="cn" onClick={open}>
            {name}
          </button>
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
