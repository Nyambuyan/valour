"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useTransition, type ReactNode } from "react";
import { LISTING_COPY } from "@/config";
import { toSearchParams } from "@/lib/catalog/list-params";
import { cn } from "@/lib/utils";
import type { ProductListParams } from "@/types";
import { useStorefront } from "@/components/storefront/StorefrontProvider";

/**
 * Shop listing state: every choice (style, gender, type, filters, sort) is kept
 * in the URL (?style=…&gender=…&type=…), so links can be shared and Back works,
 * and the server re-renders only the results — no full page reload.
 */

interface ListingNav {
  params: ProductListParams;
  pending: boolean;
  update: (patch: Partial<ProductListParams>) => void;
}

const ListingNavContext = createContext<ListingNav | null>(null);

export function useListingNav(): ListingNav {
  const value = useContext(ListingNavContext);
  if (!value) throw new Error("useListingNav must be used inside <ListingNavProvider>");
  return value;
}

export function ListingNavProvider({ params, children }: { params: ProductListParams; children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const update = (patch: Partial<ProductListParams>) => {
    // Any change goes back to page 1; a new style starts from all its subcategories.
    const next: ProductListParams = { ...params, page: 1, ...patch };
    if (patch.style !== undefined && patch.style !== params.style && patch.type === undefined) next.type = null;
    const qs = toSearchParams(next).toString();
    startTransition(() => router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  };
  return <ListingNavContext.Provider value={{ params, pending, update }}>{children}</ListingNavContext.Provider>;
}

/** The product grid area: dims and announces itself while new results load. */
export function ListingResults({ children }: { children: ReactNode }) {
  const { pending } = useListingNav();
  const { t } = useStorefront();
  return (
    <div className={cn("lres", pending && "is-pending")} aria-busy={pending}>
      {pending ? (
        <p className="lres-loading mono muted" role="status">
          {t(LISTING_COPY.loading)}
        </p>
      ) : null}
      {children}
    </div>
  );
}
