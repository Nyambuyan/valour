import { Suspense, type ReactNode } from "react";
import { StorefrontShell } from "@/components/layout";
import { LoadingSpinner } from "@/components/ui";
import { getRequestLocale } from "@/config/locale.server";

async function DynamicStorefrontLayout({
  children,
}: {
  children: ReactNode;
}) {
  const locale = await getRequestLocale();
  return <StorefrontShell locale={locale}>{children}</StorefrontShell>;
}

export default function ShopLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<LoadingSpinner className="min-h-screen" />}>
      <DynamicStorefrontLayout>{children}</DynamicStorefrontLayout>
    </Suspense>
  );
}
