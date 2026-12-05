import { permanentRedirect } from "next/navigation";

/**
 * Old wardrobe / category links (/category/old-money, /category/accessories…).
 * Styles now live on the shop page, so send visitors there, keeping the style if
 * one has the same address.
 */
export default async function LegacyCategoryPage({ params }: PageProps<"/category/[slug]">) {
  const { slug } = await params;
  permanentRedirect(/^[a-z0-9-]{1,80}$/.test(slug) ? `/products?style=${slug}` : "/products");
}
