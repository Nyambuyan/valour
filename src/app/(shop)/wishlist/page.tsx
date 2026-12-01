import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ProductCard } from "@/components/storefront/ProductCard";
import { LISTING_COPY, WISHLIST_COPY } from "@/config";
import { getRequestLocale } from "@/config/locale.server";
import { getServerSession } from "@/lib/auth";
import { getStorefrontCatalog } from "@/services";
import { getWishlistProductIds } from "@/services/wishlist.service";

export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };

export default async function WishlistPage() {
  const [locale, session] = await Promise.all([getRequestLocale(), getServerSession()]);
  if (!session) redirect("/login?callbackUrl=/wishlist");

  const [ids, catalog] = await Promise.all([getWishlistProductIds(session.user.id), getStorefrontCatalog()]);
  const byId = new Map(catalog.products.map((p) => [p.id, p]));
  const items = ids.flatMap((id) => byId.get(id) ?? []);

  return (
    <section className="sec" style={{ paddingTop: 72 }}>
      <div className="wrap">
        <div className="mono eyebrow">{WISHLIST_COPY.eyebrow[locale]}</div>
        <h1 className="serif h2 md">
          {WISHLIST_COPY.title[locale]} <span className="mono count-sup">({items.length})</span>
        </h1>
        {items.length ? (
          <div className="pgrid g4" style={{ marginTop: 48 }}>
            {items.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <div style={{ padding: "72px 0" }}>
            <p className="serif" style={{ margin: 0, fontSize: 34 }}>
              {WISHLIST_COPY.empty[locale]}
            </p>
            <p className="mono muted" style={{ margin: "12px 0 28px" }}>
              {WISHLIST_COPY.emptyHint[locale]}
            </p>
            <Link className="btn" href="/products">
              <span>{LISTING_COPY.allTitle[locale]}</span>
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
