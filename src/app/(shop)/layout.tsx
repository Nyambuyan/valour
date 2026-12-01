import { Suspense, type ReactNode } from "react";
import { StorefrontShell } from "@/components/layout";
import { LoadingSpinner } from "@/components/ui";
import { getRequestLocale } from "@/config/locale.server";
import { getStorefrontCatalog } from "@/services";

async function DynamicStorefrontLayout({ children }: { children: ReactNode }) {
  // Locale comes from a cookie (request-time); the catalogue is cached across requests.
  const [locale, catalog] = await Promise.all([getRequestLocale(), getStorefrontCatalog()]);
  return (
    <StorefrontShell locale={locale} catalog={catalog}>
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
