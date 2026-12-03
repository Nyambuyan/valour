import { Suspense, type ReactNode } from "react";
import { StorefrontShell } from "@/components/layout";
import { LoadingSpinner } from "@/components/ui";
import { getRequestLocale } from "@/config/locale.server";
import { getServerSession } from "@/lib/auth";
import { getStorefrontCatalog } from "@/services";
import { getWishlistProductIds } from "@/services/wishlist.service";

async function DynamicStorefrontLayout({ children }: { children: ReactNode }) {
  // Locale comes from a cookie (request-time); the catalogue is cached across requests.
  const [locale, catalog, session] = await Promise.all([
    getRequestLocale(),
    getStorefrontCatalog(),
    getServerSession(),
  ]);
  const viewer = session ? { id: session.user.id, name: session.user.name, isAdmin: session.user.role === "ADMIN" } : null;
  const wishlistIds = session ? await getWishlistProductIds(session.user.id) : [];
  return (
    <StorefrontShell locale={locale} catalog={catalog} viewer={viewer} wishlistIds={wishlistIds}>
      {children}
    </StorefrontShell>
  );
}

export default function ShopLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<LoadingSpinner className="min-h-screen" />}>
      <DynamicStorefrontLayout>{children}</DynamicStorefrontLayout>
    </Suspense>
  );
}
