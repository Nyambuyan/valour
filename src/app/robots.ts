import type { MetadataRoute } from "next";
import { clientEnv } from "@/config/env.client";

/**
 * /robots.txt — search engines may read the shop; private and per-visitor
 * pages (admin, account, checkout, orders, API) are left out.
 */
export default function robots(): MetadataRoute.Robots {
  const base = clientEnv.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/account", "/checkout", "/orders", "/api/", "/wishlist", "/search", "/login", "/register", "/forgot-password", "/reset-password", "/verify-email"],
    },
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
