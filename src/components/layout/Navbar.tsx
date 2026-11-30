"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LocaleSwitcher } from "@/components/shared";
import { Drawer } from "@/components/ui";
import { UI_DICTIONARY, pickLocalizedText } from "@/config";
import {
  ADMIN_ROUTES,
  STORE_NAME,
  STORE_NAVIGATION_ITEMS,
  STORE_ROUTES,
} from "@/constants";
import { useMounted } from "@/hooks";
import { cn } from "@/lib/utils";
import { useCartStore, useUiStore } from "@/stores";
import type { Locale } from "@/types";

export interface NavbarProps {
  locale: Locale;
}

export function Navbar({ locale }: NavbarProps) {
  const pathname = usePathname();
  const mounted = useMounted();
  const cartItems = useCartStore((state) => state.items);
  const isMobileNavOpen = useUiStore((state) => state.isMobileNavOpen);
  const setMobileNavOpen = useUiStore((state) => state.setMobileNavOpen);
  const setCartOpen = useUiStore((state) => state.setCartOpen);

  const totalCount = mounted
    ? cartItems.reduce((sum, item) => sum + item.quantity, 0)
    : 0;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label={pickLocalizedText(UI_DICTIONARY.nav.menuOpen, locale)}
              className="flex h-9 w-9 cursor-pointer items-center justify-center border border-[var(--border-hairline)] text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] md:hidden"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <path
                  d="M2 4.5H14M2 8H14M2 11.5H14"
                  stroke="currentColor"
                  strokeWidth="1.25"
                />
              </svg>
            </button>

            <Link
              href={STORE_ROUTES.home}
              className="font-mono text-sm font-semibold tracking-[0.28em] text-[var(--text-primary)] uppercase"
            >
              {STORE_NAME}
            </Link>
          </div>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-8 md:flex"
          >
            {STORE_NAVIGATION_ITEMS.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "ease-editorial relative py-1 font-mono text-[11px] tracking-[0.18em] uppercase transition-colors duration-200",
                    isActive
                      ? "text-[var(--text-primary)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]",
                  )}
                >
                  {pickLocalizedText(item.label, locale)}
                  {isActive ? (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-0.5 h-px bg-[var(--border-strong)]"
                    />
                  ) : null}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-3">
            <span className="hidden font-mono text-[10px] tracking-[0.16em] text-[var(--text-muted)] uppercase lg:inline">
              MNT (₮)
            </span>

            <LocaleSwitcher />

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="ease-editorial inline-flex h-8 cursor-pointer items-center gap-2 border border-[var(--border-hairline)] px-3 font-mono text-[11px] tracking-[0.16em] text-[var(--text-primary)] uppercase transition-colors duration-200 hover:border-[var(--border-strong)]"
            >
              <span>{pickLocalizedText(UI_DICTIONARY.nav.cart, locale)}</span>
              <span className="tabular-price inline-flex min-w-4 items-center justify-center bg-[var(--accent-solid)] px-1 py-0.2 text-[10px] text-[var(--accent-contrast)]">
                {totalCount}
              </span>
            </button>
          </div>
        </div>
      </header>

      <Drawer
        open={isMobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
        side="left"
        size="sm"
        title={STORE_NAME}
        subtitle={pickLocalizedText(UI_DICTIONARY.nav.currencyLabel, locale)}
        closeLabel={pickLocalizedText(UI_DICTIONARY.nav.menuClose, locale)}
      >
        <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
          {STORE_NAVIGATION_ITEMS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileNavOpen(false)}
                className={cn(
                  "flex items-center justify-between border-b border-[var(--border-hairline)] py-4 font-mono text-xs tracking-[0.18em] uppercase transition-colors",
                  isActive
                    ? "text-[var(--text-primary)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                )}
              >
                <span>{pickLocalizedText(item.label, locale)}</span>
                <span aria-hidden="true">→</span>
              </Link>
            );
          })}

          <Link
            href={ADMIN_ROUTES.dashboard}
            onClick={() => setMobileNavOpen(false)}
            className="flex items-center justify-between border-b border-[var(--border-hairline)] py-4 font-mono text-xs tracking-[0.18em] text-[var(--text-muted)] uppercase transition-colors hover:text-[var(--text-primary)]"
          >
            <span>{pickLocalizedText(UI_DICTIONARY.nav.admin, locale)}</span>
            <span aria-hidden="true">→</span>
          </Link>
        </nav>
      </Drawer>
    </>
  );
}
