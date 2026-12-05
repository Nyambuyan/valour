import Link from "next/link";
import { LISTING_COPY } from "@/config";
import { toSearchParams } from "@/lib/catalog/list-params";
import type {
  Locale,
  ProductListParams,
  ProductListResult,
  StorefrontStyle,
} from "@/types";
import { ProductCard } from "@/components/storefront/ProductCard";
import { ListingControls } from "./ListingControls";
import {
  ListingNavProvider,
  ListingResults,
  ShopNavigation,
} from "./ListingNavigation";

export interface ListingHeader {
  eyebrow: string;
  title: string;
  lede?: string | null;
  crumbs: { href: string; label: string }[];
}

/**
 * Shop listing: breadcrumbs, heading, style → gender → subcategory navigation,
 * filter bar, 4-up grid and pagination.
 */
export function ProductListing({
  locale,
  header,
  params,
  result,
  basePath,
  styles,
}: {
  locale: Locale;
  header: ListingHeader;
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
    <section className="sec" style={{ paddingTop: 56 }}>
      <div className="wrap">
        <nav aria-label="Breadcrumb" className="crumbs mono muted">
          {header.crumbs.map((c, i) => (
            <span key={c.href}>
              {i > 0 ? <span aria-hidden="true"> / </span> : null}
              {i === header.crumbs.length - 1 ? (
                <span aria-current="page">{c.label}</span>
              ) : (
                <Link className="lnk" href={c.href}>
                  {c.label}
                </Link>
              )}
            </span>
          ))}
        </nav>

        <div className="two" style={{ marginTop: 34 }}>
          <div className="in">
            <div className="mono eyebrow">{header.eyebrow}</div>
            <h1 className="serif h2 md">{header.title}</h1>
          </div>
          {header.lede ? (
            <p
              className="serif lede in"
              style={{ alignSelf: "end", maxWidth: 520 }}
            >
              {header.lede}
            </p>
          ) : null}
        </div>

        <ListingNavProvider params={params}>
          <ShopNavigation styles={styles} />
          <ListingControls
            params={params}
            facets={result.facets}
            total={result.total}
          />
          <ListingResults>
            {result.items.length ? (
              <div className="pgrid g4" style={{ marginTop: 40 }}>
                {result.items.map((p, i) => (
                  <ProductCard key={p.id} product={p} priority={i < 4} />
                ))}
              </div>
            ) : (
              <div style={{ padding: "96px 0", textAlign: "center" }}>
                <p className="serif" style={{ margin: 0, fontSize: 34 }}>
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
                  <Link
                    className="btn ghost"
                    href={pageHref(result.page - 1)}
                    rel="prev"
                  >
                    <span>{t(LISTING_COPY.prev)}</span>
                  </Link>
                ) : (
                  <span />
                )}
                <span className="mono muted">
                  {t(LISTING_COPY.page)} {result.page} {t(LISTING_COPY.of)}{" "}
                  {result.pageCount}
                </span>
                {result.page < result.pageCount ? (
                  <Link
                    className="btn ghost"
                    href={pageHref(result.page + 1)}
                    rel="next"
                  >
                    <span>{t(LISTING_COPY.next)}</span>
                  </Link>
                ) : (
                  <span />
                )}
              </nav>
            ) : null}
          </ListingResults>
        </ListingNavProvider>
      </div>
    </section>
  );
}
