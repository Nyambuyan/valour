import Link from "next/link";
import { Suspense } from "react";
import { PageHeader, PriceDisplay } from "@/components/shared";
import { Badge, Card, LoadingSpinner } from "@/components/ui";
import { PHASE_ONE_DICTIONARY, pickLocalizedText } from "@/config";
import { getRequestLocale } from "@/config/locale.server";
import { ADMIN_ROUTES, API_ROUTES } from "@/constants";

async function StorefrontFoundationContent() {
  const locale = await getRequestLocale();

  return (
    <div className="space-y-10">
      <div className="space-y-4">
        <Badge variant="subtle">
          {pickLocalizedText(PHASE_ONE_DICTIONARY.architectureBadge, locale)}
        </Badge>
        <PageHeader
          title={pickLocalizedText(
            PHASE_ONE_DICTIONARY.storefrontTitle,
            locale,
          )}
          description={pickLocalizedText(
            PHASE_ONE_DICTIONARY.storefrontSubtitle,
            locale,
          )}
        />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="space-y-3">
          <p className="text-[11px] font-medium tracking-[0.16em] text-neutral-500 uppercase dark:text-neutral-400">
            {pickLocalizedText(PHASE_ONE_DICTIONARY.sampleItemLabel, locale)}
          </p>
          <p className="text-2xl font-medium tracking-tight">
            <PriceDisplay amountMnt={289000} locale={locale} showCode />
          </p>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            <PriceDisplay amountMnt={289000} locale={locale} />
          </p>
        </Card>

        <Card className="flex flex-col justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[11px] font-medium tracking-[0.16em] text-neutral-500 uppercase dark:text-neutral-400">
              Architecture Boundaries
            </p>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              Customer routes, server-protected admin routes, and typed API
              endpoints are cleanly separated.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href={ADMIN_ROUTES.dashboard}
              className="inline-flex h-9 items-center border border-neutral-300 px-4 text-xs font-medium tracking-wider uppercase transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
            >
              {pickLocalizedText(PHASE_ONE_DICTIONARY.adminLink, locale)}
            </Link>
            <Link
              href={API_ROUTES.health}
              className="inline-flex h-9 items-center bg-neutral-950 px-4 text-xs font-medium tracking-wider text-white uppercase transition-colors hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
            >
              {pickLocalizedText(PHASE_ONE_DICTIONARY.apiHealthLink, locale)}
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default function ShopHomePage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <StorefrontFoundationContent />
    </Suspense>
  );
}
