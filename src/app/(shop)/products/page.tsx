import type { Metadata } from "next";
import { ProductListing } from "@/components/catalog/ProductListing";
import { LISTING_COPY } from "@/config";
import { getRequestLocale } from "@/config/locale.server";
import { parseListParams } from "@/lib/catalog/list-params";
import { getActiveStyles, listProducts } from "@/services";

export async function generateMetadata({ searchParams }: PageProps<"/products">): Promise<Metadata> {
  const [raw, styles] = await Promise.all([searchParams, getActiveStyles()]);
  const style = styles.find((s) => s.slug === raw.style);
  return {
    title: style ? style.name : "Shop all",
    description: style?.description ?? "Every Valour piece — ready stock and pre-order, prices in MNT.",
    alternates: { canonical: style ? `/products?style=${style.slug}` : "/products" },
  };
}

/**
 * The shop: style → ALL / MEN / WOMEN → subcategory, plus sort and filters, all
 * kept in the URL. Styles and subcategories come from the database (admin).
 */
export default async function ShopPage({ searchParams }: PageProps<"/products">) {
  const [locale, raw, styles] = await Promise.all([getRequestLocale(), searchParams, getActiveStyles()]);
  const parsed = parseListParams(raw);

  // A hidden, deleted or misspelt style / subcategory falls back to ALL.
  const style = styles.find((s) => s.slug === parsed.style) ?? null;
  const params = {
    ...parsed,
    style: style?.slug ?? null,
    type: style && style.subcategories.some((sub) => sub.slug === parsed.type) ? parsed.type : null,
  };
  const result = await listProducts(params);

  return (
    <ProductListing
      locale={locale}
      basePath="/products"
      params={params}
      result={result}
      styles={styles}
      header={{
        eyebrow: LISTING_COPY.allEyebrow[locale],
        title: style?.name ?? LISTING_COPY.allTitle[locale],
        lede: style ? style.description : LISTING_COPY.allLede[locale],
        crumbs: [
          { href: "/", label: LISTING_COPY.breadcrumbHome[locale] },
          { href: "/products", label: LISTING_COPY.breadcrumbStore[locale] },
          ...(style ? [{ href: `/products?style=${style.slug}`, label: style.name }] : []),
        ],
      }}
    />
  );
}
