import Link from "next/link";
import type { ReactNode } from "react";
import { PHASE_ONE_DICTIONARY, pickLocalizedText } from "@/config";
import { STORE_NAME, STORE_ROUTES } from "@/constants";
import type { Locale } from "@/types";
import { LocaleSwitcher } from "@/components/shared";

export interface StorefrontShellProps {
  locale: Locale;
  children: ReactNode;
}

export function StorefrontShell({ locale, children }: StorefrontShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-white text-neutral-950 dark:bg-neutral-950 dark:text-neutral-50">
      <header className="border-b border-neutral-200 dark:border-neutral-800">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-6">
          <Link
            href={STORE_ROUTES.home}
            className="text-sm font-semibold tracking-[0.24em] uppercase"
          >
            {STORE_NAME}
          </Link>
          <div className="flex items-center gap-4">
            <span className="hidden text-[11px] tracking-[0.14em] text-neutral-500 uppercase sm:inline dark:text-neutral-400">
              MNT (₮)
            </span>
            <LocaleSwitcher />
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-6 py-12">
        {children}
      </main>

      <footer className="border-t border-neutral-200 dark:border-neutral-800">
        <div className="mx-auto flex w-full max-w-6xl flex-col justify-between gap-2 px-6 py-6 text-xs text-neutral-500 sm:flex-row sm:items-center dark:text-neutral-400">
          <span>{STORE_NAME}</span>
          <span>{pickLocalizedText(PHASE_ONE_DICTIONARY.brandTagline, locale)}</span>
        </div>
      </footer>
    </div>
  );
}
