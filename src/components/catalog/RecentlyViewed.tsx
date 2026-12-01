"use client";

import { PDP_COPY } from "@/config";
import { useMounted } from "@/hooks";
import { useRecentlyViewedStore } from "@/stores";
import { ProductCard } from "@/components/storefront/ProductCard";
import { useStorefront } from "@/components/storefront/StorefrontProvider";

/** Up to four recently viewed pieces (this browser), excluding the current one. */
export function RecentlyViewed({ excludeId }: { excludeId?: string }) {
  const { t, productsById } = useStorefront();
  const mounted = useMounted();
  const ids = useRecentlyViewedStore((s) => s.ids);
  if (!mounted) return null;

  const items = ids
    .filter((id) => id !== excludeId)
    .flatMap((id) => productsById.get(id) ?? [])
    .slice(0, 4);
  if (items.length === 0) return null;

  return (
    <section className="sec" style={{ paddingTop: 0 }}>
      <div className="wrap">
        <div className="mono eyebrow">(—) {t(PDP_COPY.recentlyViewed)}</div>
        <div className="row4" style={{ marginTop: 32 }}>
          {items.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </div>
    </section>
  );
}
