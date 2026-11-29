import { Suspense } from "react";
import { PageHeader } from "@/components/shared";
import { Card, LoadingSpinner } from "@/components/ui";
import { PHASE_ONE_DICTIONARY, pickLocalizedText } from "@/config";
import { getRequestLocale } from "@/config/locale.server";

async function AdminDashboardContent() {
  const locale = await getRequestLocale();

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="PHASE 01"
        title={pickLocalizedText(PHASE_ONE_DICTIONARY.adminTitle, locale)}
      />
      <Card>
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          Authorized admin workspace shell.
        </p>
      </Card>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <AdminDashboardContent />
    </Suspense>
  );
}
