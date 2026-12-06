import Link from "next/link";
import { LISTING_COPY } from "@/config";
import { toSearchParams } from "@/lib/catalog/list-params";
import type { Locale, ProductListParams, ProductListResult, StorefrontStyle } from "@/types";
import { ProductCard } from "@/components/storefront/ProductCard";
import { ListingLayout } from "./ListingControls";
import { ListingNavProvider, ListingResults } from "./ListingNavigation";

/**
 * Shop listing: title + count, filter sidebar (style → type, gender, price,
 * size, colour, availability), product grid and pagination.
 */
export function ProductListing({
  locale,
  params,
  result,
  basePath,
  styles,
}: {
  locale: Locale;
  params: ProductListParams;
  result: ProductListResult;
  basePath: string;
  styles: StorefrontStyle[];
}) {
  const t = (text: { mn: string; en: string }) => text[locale];
  const pageHref = (page: number) => {
    const qs = toSearchParams({ ...params, page }).toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  return (
    <section className="lpage">
      <div className="wrap">
        <ListingNavProvider params={params}>
          <ListingLayout styles={styles} facets={result.facets} total={result.total}>
            <ListingResults>
              {result.items.length ? (
                <div className="pgrid lgrid">
                  {result.items.map((p, i) => (
                    <ProductCard key={p.id} product={p} priority={i < 3} />
                  ))}
                </div>
              ) : (
                <div className="lempty">
                  <p className="serif" style={{ margin: 0, fontSize: 30 }}>
                    {t(LISTING_COPY.empty)}
                  </p>
                  <p className="mono muted" style={{ margin: "12px 0 0" }}>
                    {t(LISTING_COPY.emptyHint)}
                  </p>
                </div>
              )}

              {result.pageCount > 1 ? (
                <nav className="pager" aria-label={t(LISTING_COPY.page)}>
                  {result.page > 1 ? (
                    <Link className="btn ghost" href={pageHref(result.page - 1)} rel="prev">
                      <span>{t(LISTING_COPY.prev)}</span>
                    </Link>
                  ) : (
                    <span />
                  )}
                  <span className="mono muted">
                    {t(LISTING_COPY.page)} {result.page} {t(LISTING_COPY.of)} {result.pageCount}
                  </span>
                  {result.page < result.pageCount ? (
                    <Link className="btn ghost" href={pageHref(result.page + 1)} rel="next">
                      <span>{t(LISTING_COPY.next)}</span>
                    </Link>
                  ) : (
                    <span />
                  )}
                </nav>
              ) : null}
            </ListingResults>
          </ListingLayout>
        </ListingNavProvider>
      </div>
    </section>
  );
}
