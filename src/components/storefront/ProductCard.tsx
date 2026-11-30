"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { PriceDisplay } from "@/components/shared";
import { Badge } from "@/components/ui";
import { UI_DICTIONARY, pickLocalizedText } from "@/config";
import { cn } from "@/lib/utils";
import type { Locale, ProductCardData } from "@/types";

export interface ProductCardProps {
  product: ProductCardData;
  locale: Locale;
  href?: string;
  onQuickView?: (product: ProductCardData) => void;
  onQuickAdd?: (product: ProductCardData, variantId: string) => void;
  priority?: boolean;
  className?: string;
}

export function ProductCard({
  product,
  locale,
  href,
  onQuickView,
  onQuickAdd,
  priority = false,
  className,
}: ProductCardProps) {
  const firstAvailableVariant = product.variants.find(
    (variant) => variant.inStock,
  );
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    firstAvailableVariant?.id ?? product.variants[0]?.id ?? "",
  );

  const productName = pickLocalizedText(product.name, locale);
  const categoryName = pickLocalizedText(product.category, locale);
  const badgeLabel = product.badge
    ? pickLocalizedText(product.badge, locale)
    : null;

  const hasDiscount =
    typeof product.compareAtPriceMnt === "number" &&
    product.compareAtPriceMnt > product.priceMnt;

  const imageFrame = (
    <div className="relative aspect-[3/4] w-full overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-muted)]">
      <Image
        src={product.primaryImage.url}
        alt={pickLocalizedText(product.primaryImage.alt, locale)}
        fill
        priority={priority}
        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        className={cn(
          "ease-editorial object-cover transition-transform duration-700 group-hover:scale-[1.03]",
          !product.inStock ? "opacity-60 grayscale-[35%]" : undefined,
        )}
      />

      {product.secondaryImage ? (
        <Image
          src={product.secondaryImage.url}
          alt={pickLocalizedText(product.secondaryImage.alt, locale)}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="ease-editorial object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        />
      ) : null}

      <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap gap-1.5">
        {!product.inStock ? (
          <Badge variant="default">
            {pickLocalizedText(UI_DICTIONARY.product.soldOut, locale)}
          </Badge>
        ) : badgeLabel ? (
          <Badge variant="default">{badgeLabel}</Badge>
        ) : null}
      </div>

      {onQuickView || (onQuickAdd && product.inStock && selectedVariantId) ? (
        <div className="ease-editorial absolute inset-x-3 bottom-3 flex flex-col gap-2 bg-[var(--bg-elevated)]/95 p-2.5 opacity-100 backdrop-blur-sm transition-all duration-300 md:translate-y-2 md:opacity-0 md:group-focus-within:translate-y-0 md:group-focus-within:opacity-100 md:group-hover:translate-y-0 md:group-hover:opacity-100">
          {product.variants.length > 0 && onQuickAdd && product.inStock ? (
            <div className="flex flex-wrap items-center gap-1">
              {product.variants.map((variant) => {
                const isSelected = variant.id === selectedVariantId;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    disabled={!variant.inStock}
                    onClick={() => setSelectedVariantId(variant.id)}
                    className={cn(
                      "min-w-7 cursor-pointer border px-1.5 py-0.5 font-mono text-[10px] tracking-wider uppercase transition-colors disabled:cursor-not-allowed disabled:opacity-35",
                      isSelected
                        ? "border-[var(--border-strong)] bg-[var(--accent-solid)] text-[var(--accent-contrast)]"
                        : "border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]",
                    )}
                  >
                    {variant.label}
                  </button>
                );
              })}
            </div>
          ) : null}

          <div className="flex items-center gap-1.5">
            {onQuickAdd && product.inStock && selectedVariantId ? (
              <button
                type="button"
                onClick={() => onQuickAdd(product, selectedVariantId)}
                className="flex-1 cursor-pointer bg-[var(--accent-solid)] px-3 py-2 text-[10px] font-medium tracking-[0.16em] text-[var(--accent-contrast)] uppercase transition-opacity hover:opacity-85"
              >
                {pickLocalizedText(UI_DICTIONARY.product.addToBag, locale)}
              </button>
            ) : null}

            {onQuickView ? (
              <button
                type="button"
                onClick={() => onQuickView(product)}
                className="cursor-pointer border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-[10px] font-medium tracking-[0.14em] text-[var(--text-primary)] uppercase transition-colors hover:border-[var(--border-strong)]"
              >
                {pickLocalizedText(UI_DICTIONARY.product.quickView, locale)}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );

  return (
    <article className={cn("group flex flex-col gap-3.5", className)}>
      {href ? (
        <Link href={href} className="block focus-visible:outline-2">
          {imageFrame}
        </Link>
      ) : (
        imageFrame
      )}

      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <p className="font-mono text-[10px] tracking-[0.18em] text-[var(--text-muted)] uppercase">
            {categoryName}
          </p>
          {href ? (
            <Link
              href={href}
              className="block truncate text-sm font-medium tracking-[-0.01em] text-[var(--text-primary)] transition-opacity hover:opacity-70"
            >
              {productName}
            </Link>
          ) : (
            <h3 className="truncate text-sm font-medium tracking-[-0.01em] text-[var(--text-primary)]">
              {productName}
            </h3>
          )}
        </div>

        <div className="shrink-0 text-right">
          <PriceDisplay
            amountMnt={product.priceMnt}
            locale={locale}
            className="block text-sm font-medium text-[var(--text-primary)]"
          />
          {hasDiscount && product.compareAtPriceMnt ? (
            <PriceDisplay
              amountMnt={product.compareAtPriceMnt}
              locale={locale}
              className="block text-xs text-[var(--text-muted)] line-through"
            />
          ) : null}
        </div>
      </div>
    </article>
  );
}
