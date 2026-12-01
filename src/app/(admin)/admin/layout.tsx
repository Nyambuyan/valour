import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { PATHNAME_HEADER } from "@/proxy";
import { Suspense, type ReactNode } from "react";
import { AdminShell } from "@/components/layout";
import { EmptyState, LoadingSpinner } from "@/components/ui";
import { PHASE_ONE_DICTIONARY, pickLocalizedText } from "@/config";
import { getRequestLocale } from "@/config/locale.server";
import { STORE_ROUTES, USER_ROLES } from "@/constants";
import { getServerSession } from "@/lib/auth";

async function ProtectedAdminLayout({ children }: { children: ReactNode }) {
  const [locale, session] = await Promise.all([
    getRequestLocale(),
    getServerSession(),
  ]);

  // Signed-out visitors go to login and come back to the exact page they asked for.
  if (!session) {
    const requested = (await headers()).get(PATHNAME_HEADER) ?? "/admin";
    const back = requested.startsWith("/admin") ? requested : "/admin";
    redirect(`/login?callbackUrl=${encodeURIComponent(back)}`);
  }
  const isAuthorizedAdmin = session.user.role === USER_ROLES.ADMIN;

  if (!isAuthorizedAdmin) {
    return (
      <AdminShell locale={locale}>
        <EmptyState
          title={pickLocalizedText(
            PHASE_ONE_DICTIONARY.adminRestrictedTitle,
            locale,
          )}
          description={pickLocalizedText(
            PHASE_ONE_DICTIONARY.adminRestrictedDescription,
            locale,
          )}
          action={
            <Link
              href={STORE_ROUTES.home}
              className="inline-flex h-10 items-center bg-neutral-950 px-5 text-xs font-medium tracking-wider text-white uppercase transition-colors hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
            >
              {pickLocalizedText(PHASE_ONE_DICTIONARY.backToStore, locale)}
            </Link>
          }
        />
      </AdminShell>
    );
  }

  return <AdminShell locale={locale}>{children}</AdminShell>;
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<LoadingSpinner className="min-h-screen" />}>
      <ProtectedAdminLayout>{children}</ProtectedAdminLayout>
    </Suspense>
  );
}
