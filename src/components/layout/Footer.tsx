import Link from "next/link";
import { PHASE_ONE_DICTIONARY, UI_DICTIONARY, pickLocalizedText } from "@/config";
import {
  ADMIN_ROUTES,
  API_ROUTES,
  STORE_NAME,
  STORE_NAVIGATION_ITEMS,
} from "@/constants";
import type { Locale } from "@/types";

export interface FooterProps {
  locale: Locale;
}

export function Footer({ locale }: FooterProps) {
  return (
    <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-5 py-14 sm:grid-cols-2 sm:px-8 lg:grid-cols-4">
        <div className="space-y-3">
          <p className="font-mono text-sm font-semibold tracking-[0.26em] text-[var(--text-primary)] uppercase">
            {STORE_NAME}
          </p>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            {pickLocalizedText(PHASE_ONE_DICTIONARY.brandTagline, locale)}
          </p>
        </div>

        <div className="space-y-3">
          <p className="font-mono text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
            {pickLocalizedText(UI_DICTIONARY.footer.navigationHeading, locale)}
          </p>
          <ul className="space-y-2">
            {STORE_NAVIGATION_ITEMS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="text-xs text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                >
                  {pickLocalizedText(item.label, locale)}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3">
          <p className="font-mono text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
            {pickLocalizedText(UI_DICTIONARY.footer.systemHeading, locale)}
          </p>
          <ul className="space-y-2">
            <li>
              <Link
                href={ADMIN_ROUTES.dashboard}
                className="text-xs text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
              >
                {pickLocalizedText(PHASE_ONE_DICTIONARY.adminLink, locale)}
              </Link>
            </li>
            <li>
              <Link
                href={API_ROUTES.health}
                className="text-xs text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
              >
                {pickLocalizedText(PHASE_ONE_DICTIONARY.apiHealthLink, locale)}
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <p className="font-mono text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
            {pickLocalizedText(UI_DICTIONARY.footer.currencyHeading, locale)}
          </p>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            {pickLocalizedText(UI_DICTIONARY.footer.rights, locale)}
          </p>
        </div>
      </div>
    </footer>
  );
}
