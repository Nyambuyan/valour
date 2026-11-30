import type { ReactNode } from "react";
import type { Locale } from "@/types";
import { CartDrawer } from "./CartDrawer";
import { Footer } from "./Footer";
import { Navbar } from "./Navbar";

export interface StorefrontShellProps {
  locale: Locale;
  children: ReactNode;
}

export function StorefrontShell({ locale, children }: StorefrontShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Navbar locale={locale} />
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-5 py-10 sm:px-8 sm:py-14">
        {children}
      </main>
      <Footer locale={locale} />
      <CartDrawer locale={locale} />
    </div>
  );
}
