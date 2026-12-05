import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductPurchase } from "@/components/catalog/ProductPurchase";
import { RecentlyViewed } from "@/components/catalog/RecentlyViewed";
import { ProductCard } from "@/components/storefront/ProductCard";
import { LISTING_COPY, PDP_COPY, clientEnv } from "@/config";
import { getRequestLocale } from "@/config/locale.server";
import { getProductDetail } from "@/services";
import type { ProductDetail } from "@/types";

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const detail = await getProductDetail(slug);
  if (!detail) return { title: "Not found" };
  const { product } = detail;
  return {
    title: product.name.en,
    description: product.description.en,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      title: `${product.name.en} — Valour`,
      description: product.description.en,
      images: product.colors.map((c) => ({ url: c.imageUrl, alt: c.imageAlt.en })),
    },
  };
}

/** schema.org Product markup for rich results. */
function productJsonLd({ product, reviews }: ProductDetail) {
  const base = clientEnv.NEXT_PUBLIC_APP_URL;
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name.en,
    description: product.description.en,
    sku: product.styleCode,
    brand: { "@type": "Brand", name: "Valour" },
    image: product.colors.map((c) => new URL(c.imageUrl, base).toString()),
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "MNT",
      lowPrice: Math.min(...product.variants.map((v) => v.priceMnt)),
      highPrice: Math.max(...product.variants.map((v) => v.priceMnt)),
      offerCount: product.variants.length,
      availability: product.variants.some((v) => v.available)
        ? product.availability === "PRE_ORDER"
          ? "https://schema.org/PreOrder"
          : "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      url: new URL(`/products/${product.slug}`, base).toString(),
    },
    ...(product.ratingCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.ratingAvg.toFixed(1),
            reviewCount: product.ratingCount,
          },
          review: reviews.slice(0, 5).map((r) => ({
            "@type": "Review",
            reviewRating: { "@type": "Rating", ratingValue: r.rating },
            author: { "@type": "Person", name: r.authorName },
            reviewBody: r.body,
          })),
        }
      : {}),
  };
}

function Stars({ value }: { value: number }) {
  return (
    <span className="stars" aria-label={`${value.toFixed(1)} / 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} aria-hidden="true" className={n <= Math.round(value) ? "on" : undefined}>
          ★
        </span>
      ))}
    </span>
  );
}

export default async function ProductPage({ params, searchParams }: PageProps<"/products/[slug]">) {
  const [{ slug }, sp, locale] = await Promise.all([params, searchParams, getRequestLocale()]);
  const detail = await getProductDetail(slug);
  if (!detail) notFound();

  const { product, specs, reviews, related } = detail;
  const t = (text: { mn: string; en: string }) => text[locale];
  const colorKey = typeof sp.color === "string" ? sp.color : null;
  const dateFmt = new Intl.DateTimeFormat(locale === "mn" ? "mn-MN" : "en-GB", { dateStyle: "medium" });

  return (
    <>
      <script
        type="application/ld+json"
        // JSON.stringify output with "<" escaped cannot break out of the script tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd(detail)).replace(/</g, "\\u003c") }}
      />

      <section className="wrap" style={{ paddingTop: 40 }}>
        <nav aria-label="Breadcrumb" className="crumbs mono muted">
          <Link className="lnk" href="/">
            {t(LISTING_COPY.breadcrumbHome)}
          </Link>
          <span aria-hidden="true"> / </span>
          <Link className="lnk" href="/products">
            {t(LISTING_COPY.breadcrumbStore)}
          </Link>
          <span aria-hidden="true"> / </span>
          {product.style ? (
            <>
              <Link className="lnk" href={`/products?style=${product.style.slug}`}>
                {product.style.name}
              </Link>
              <span aria-hidden="true"> / </span>
            </>
          ) : null}
          {product.style && product.subcategory ? (
            <>
              <Link className="lnk" href={`/products?style=${product.style.slug}&type=${product.subcategory.slug}`}>
                {product.subcategory.name}
              </Link>
              <span aria-hidden="true"> / </span>
            </>
          ) : null}
          <span aria-current="page">{t(product.name)}</span>
        </nav>

        <ProductPurchase product={product} initialColorKey={colorKey} />
      </section>

      <section className="sec" style={{ paddingBottom: 96 }}>
        <div className="wrap two">
          <div>
            <div className="mono eyebrow">(01) — {t(PDP_COPY.specs)}</div>
            <dl className="specs">
              {specs.map((s) => (
                <div key={s.label.en}>
                  <dt className="mono muted">{t(s.label)}</dt>
                  <dd>{t(s.value)}</dd>
                </div>
              ))}
              <div>
                <dt className="mono muted">{t(PDP_COPY.styleCode)}</dt>
                <dd className="mono">{product.styleCode}</dd>
              </div>
            </dl>
          </div>

          <div id="reviews">
            <div className="mono eyebrow">(02) — {t(PDP_COPY.reviews)}</div>
            {product.ratingCount > 0 ? (
              <div style={{ display: "flex", alignItems: "baseline", gap: 14, margin: "22px 0 8px" }}>
                <span className="serif" style={{ fontSize: 56, lineHeight: 1 }}>
                  {product.ratingAvg.toFixed(1)}
                </span>
                <Stars value={product.ratingAvg} />
                <span className="mono muted">
                  {t(PDP_COPY.basedOn)} {product.ratingCount} {t(PDP_COPY.reviewsCount)}
                </span>
              </div>
            ) : null}
            {reviews.length ? (
              <ul className="reviews">
                {reviews.map((r) => (
                  <li key={r.id}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                      <Stars value={r.rating} />
                      <span className="mono muted">{dateFmt.format(new Date(r.createdAt))}</span>
                    </div>
                    {r.title ? <p className="cap" style={{ margin: "12px 0 6px", fontSize: 11 }}>{r.title}</p> : null}
                    <p className="body" style={{ marginTop: r.title ? 0 : 12 }}>
                      {r.body}
                    </p>
                    <p className="mono muted" style={{ margin: "10px 0 0" }}>
                      {r.authorName}
                      {r.isVerifiedPurchase ? ` · ${t(PDP_COPY.verified)}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <div style={{ marginTop: 22 }}>
                <p className="serif" style={{ margin: 0, fontSize: 28 }}>
                  {t(PDP_COPY.noReviews)}
                </p>
                <p className="mono muted" style={{ margin: "10px 0 0" }}>
                  {t(PDP_COPY.noReviewsHint)}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {related.length ? (
        <section className="sec" style={{ paddingTop: 0, paddingBottom: 96 }}>
          <div className="wrap">
            <div className="mono eyebrow">(03) — {t(PDP_COPY.related)}</div>
            <div className="row4" style={{ marginTop: 32 }}>
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <RecentlyViewed excludeId={product.id} />
    </>
  );
}
