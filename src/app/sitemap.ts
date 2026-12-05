import type { MetadataRoute } from "next";
import { clientEnv } from "@/config/env.client";
import { getActiveStyles, getProductSlugs } from "@/services";

/**
 * /sitemap.xml — every page Google should know about: home, the shop, each
 * active style, and each visible product. Built from the database and refreshed
 * whenever the catalogue changes (same cache tag as the shop).
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = clientEnv.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  const [styles, slugs] = await Promise.all([getActiveStyles(), getProductSlugs()]);
  return [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/products`, changeFrequency: "daily", priority: 0.9 },
    ...styles.map((s) => ({ url: `${base}/products?style=${s.slug}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...slugs.map((slug) => ({ url: `${base}/products/${slug}`, changeFrequency: "weekly" as const, priority: 0.7 })),
  ];
}
