import type { Metadata } from "next";
import { ProductListing } from "@/components/catalog/ProductListing";
import { LISTING_COPY } from "@/config";
import { getRequestLocale } from "@/config/locale.server";
import { parseListParams } from "@/lib/catalog/list-params";
import { listProducts } from "@/services";

export const metadata: Metadata = {
  title: "Shop all",
  description: "Every Valour piece — Gorpcore, Old Money and Street. Ready stock and pre-order, prices in MNT.",
  alternates: { canonical: "/products" },
};

export default async function AllProductsPage({ searchParams }: PageProps<"/products">) {
  const [locale, raw] = await Promise.all([getRequestLocale(), searchParams]);
  const params = parseListParams(raw, { kind: "all" });
  const result = await listProducts(params);

  return (
    <ProductListing
      locale={locale}
      basePath="/products"
      params={params}
      result={result}
      header={{
        eyebrow: LISTING_COPY.allEyebrow[locale],
        title: LISTING_COPY.allTitle[locale],
        lede: LISTING_COPY.allLede[locale],
        crumbs: [
          { href: "/", label: LISTING_COPY.breadcrumbHome[locale] },
          { href: "/products", label: LISTING_COPY.breadcrumbStore[locale] },
        ],
      }}
    />
  );
}
