import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductListing } from "@/components/catalog/ProductListing";
import { LISTING_COPY } from "@/config";
import { getRequestLocale } from "@/config/locale.server";
import { parseListParams } from "@/lib/catalog/list-params";
import { getCatalogScope, listProducts } from "@/services";

export async function generateMetadata({ params }: PageProps<"/category/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const scope = await getCatalogScope(slug);
  if (!scope) return { title: "Not found" };
  return {
    title: scope.name.en,
    description: scope.tagline?.en ?? `Shop ${scope.name.en} at Valour — prices in MNT.`,
    alternates: { canonical: `/category/${scope.slug}` },
    openGraph: { title: `${scope.name.en} — Valour`, images: scope.heroImage ? [scope.heroImage] : undefined },
  };
}

/** One page per wardrobe (gorpcore, old-money, street) or product category. */
export default async function CategoryPage({ params, searchParams }: PageProps<"/category/[slug]">) {
  const [{ slug }, raw, locale] = await Promise.all([params, searchParams, getRequestLocale()]);
  const scope = await getCatalogScope(slug);
  if (!scope) notFound();

  const listParams = parseListParams(raw, { kind: scope.kind, slug: scope.slug });
  const result = await listProducts(listParams);

  return (
    <ProductListing
      locale={locale}
      basePath={`/category/${scope.slug}`}
      params={listParams}
      result={result}
      header={{
        eyebrow: `(—) ${scope.kicker[locale]}`,
        title: scope.name[locale],
        lede: scope.tagline?.[locale],
        crumbs: [
          { href: "/", label: LISTING_COPY.breadcrumbHome[locale] },
          { href: "/products", label: LISTING_COPY.breadcrumbStore[locale] },
          { href: `/category/${scope.slug}`, label: scope.name[locale] },
        ],
      }}
    />
  );
}
