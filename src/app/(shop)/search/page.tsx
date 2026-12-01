import type { Metadata } from "next";
import { ProductCard } from "@/components/storefront/ProductCard";
import { LISTING_COPY, SEARCH_COPY } from "@/config";
import { getRequestLocale } from "@/config/locale.server";
import { searchProducts } from "@/services";

export const metadata: Metadata = { title: "Search", robots: { index: false } };

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const [locale, raw] = await Promise.all([getRequestLocale(), searchParams]);
  const q = (typeof raw.q === "string" ? raw.q : "").trim().slice(0, 80);
  const results = q.length >= 2 ? await searchProducts(q, 48) : [];

  return (
    <section className="sec" style={{ paddingTop: 72 }}>
      <div className="wrap">
        <div className="mono eyebrow">{SEARCH_COPY.eyebrow[locale]}</div>
        <h1 className="serif h2 md">
          {q.length < 2 ? SEARCH_COPY.typeMore[locale] : results.length ? `${SEARCH_COPY.resultsFor[locale]} “${q}”` : `${SEARCH_COPY.none[locale]} “${q}”`}
        </h1>
        {q.length >= 2 && results.length === 0 ? (
          <p className="body" style={{ marginTop: 22 }}>
            {SEARCH_COPY.noneHint[locale]}
          </p>
        ) : null}
        {results.length ? (
          <>
            <p className="mono muted" style={{ marginTop: 22 }}>
              {results.length} {LISTING_COPY.results[locale]}
            </p>
            <div className="pgrid g4" style={{ marginTop: 32 }}>
              {results.map((p, i) => (
                <ProductCard key={p.id} product={p} priority={i < 4} />
              ))}
            </div>
          </>
        ) : null}
      </div>
    </section>
  );
}
