"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useTransition, type ReactNode } from "react";
import { LISTING_COPY } from "@/config";
import { toSearchParams } from "@/lib/catalog/list-params";
import { cn } from "@/lib/utils";
import type { ProductListParams, StorefrontStyle } from "@/types";
import { useStorefront } from "@/components/storefront/StorefrontProvider";

/**
 * Shop navigation: style → ALL / MEN / WOMEN → subcategory. Every choice is kept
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

function Tab({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className={cn("snav-tab", on && "on")} aria-pressed={on} onClick={onClick}>
      {children}
    </button>
  );
}

export function ShopNavigation({ styles }: { styles: StorefrontStyle[] }) {
  const { t } = useStorefront();
  const { params, update } = useListingNav();
  const style = styles.find((s) => s.slug === params.style) ?? null;

  return (
    <div className="snav">
      {styles.length ? (
        <div className="snav-row snav-styles" role="group" aria-label={t(LISTING_COPY.styleLabel)}>
          <Tab on={!style} onClick={() => update({ style: null, type: null })}>
            {t(LISTING_COPY.all)}
          </Tab>
          {styles.map((s) => (
            <Tab key={s.slug} on={style?.slug === s.slug} onClick={() => update({ style: s.slug })}>
              {s.name}
            </Tab>
          ))}
        </div>
      ) : null}

      <div className="snav-card">
        <div className="mono muted">{t(LISTING_COPY.styleLabel)}</div>
        <p className="snav-title">{style?.name ?? t(LISTING_COPY.allStyles)}</p>
        {style?.description ? <p className="snav-desc">{style.description}</p> : null}

        <div className="snav-row snav-gender" role="group" aria-label={t(LISTING_COPY.genderLabel)}>
          <Tab on={params.gender === null} onClick={() => update({ gender: null })}>
            {t(LISTING_COPY.all)}
          </Tab>
          <Tab on={params.gender === "men"} onClick={() => update({ gender: "men" })}>
            {t(LISTING_COPY.men)}
          </Tab>
          <Tab on={params.gender === "women"} onClick={() => update({ gender: "women" })}>
            {t(LISTING_COPY.women)}
          </Tab>
        </div>

        {style && style.subcategories.length ? (
          <div className="snav-row snav-types" role="group" aria-label={t(LISTING_COPY.typeLabel)}>
            <Tab on={params.type === null} onClick={() => update({ type: null })}>
              {t(LISTING_COPY.all)}
            </Tab>
            {style.subcategories.map((sub) => (
              <Tab key={sub.slug} on={params.type === sub.slug} onClick={() => update({ type: sub.slug })}>
                {sub.name}
              </Tab>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
