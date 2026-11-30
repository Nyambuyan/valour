import { Suspense } from "react";
import { DesignSystemShowcase } from "@/components/storefront";
import { ProductGridSkeleton } from "@/components/ui";
import { getRequestLocale } from "@/config/locale.server";

async function StorefrontShowcaseContent() {
  const locale = await getRequestLocale();
  return <DesignSystemShowcase locale={locale} />;
}

export default function ShopHomePage() {
  return (
    <Suspense fallback={<ProductGridSkeleton count={3} />}>
      <StorefrontShowcaseContent />
    </Suspense>
  );
}
