import Link from "next/link";
import type { ReactNode } from "react";
import { LocaleSwitcher } from "@/components/shared";
import { ADMIN_ROUTES, STORE_NAME, STORE_ROUTES } from "@/constants";
import type { Locale } from "@/types";

export interface AdminShellProps {
  locale: Locale;
  children: ReactNode;
}

export function AdminShell({ locale, children }: AdminShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-surface)] text-[var(--text-primary)]">
      <header className="sticky top-0 z-40 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-5 sm:px-8">
          <div className="flex items-center gap-4">
            <Link
              href={ADMIN_ROUTES.dashboard}
              className="font-mono text-sm font-semibold tracking-[0.22em] uppercase"
            >
              {STORE_NAME} / ADMIN
            </Link>
            <span className="border border-[var(--border-hairline)] px-2 py-0.5 font-mono text-[10px] tracking-[0.14em] text-[var(--text-muted)] uppercase">
              {locale}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link
              href={STORE_ROUTES.home}
              className="font-mono text-[11px] tracking-[0.16em] text-[var(--text-secondary)] uppercase transition-colors hover:text-[var(--text-primary)]"
            >
              Storefront
            </Link>
            <LocaleSwitcher />
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-5 py-10 sm:px-8">
        {children}
      </main>
    </div>
  );
}
