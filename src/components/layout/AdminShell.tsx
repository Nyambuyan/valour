import Link from "next/link";
import type { ReactNode } from "react";
import { ADMIN_ROUTES, STORE_NAME, STORE_ROUTES } from "@/constants";
import type { Locale } from "@/types";
import { LocaleSwitcher } from "@/components/shared";

export interface AdminShellProps {
  locale: Locale;
  children: ReactNode;
}

export function AdminShell({ locale, children }: AdminShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-neutral-50 text-neutral-950 dark:bg-black dark:text-neutral-50">
      <header className="border-b border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-4">
            <Link
              href={ADMIN_ROUTES.dashboard}
              className="text-sm font-semibold tracking-[0.2em] uppercase"
            >
              {STORE_NAME} / ADMIN
            </Link>
            <span className="text-[11px] tracking-[0.12em] text-neutral-500 uppercase dark:text-neutral-400">
              {locale.toUpperCase()}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link
              href={STORE_ROUTES.home}
              className="text-xs tracking-[0.12em] text-neutral-600 uppercase transition-colors hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-white"
            >
              Storefront
            </Link>
            <LocaleSwitcher />
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-6 py-10">
        {children}
      </main>
    </div>
  );
}
