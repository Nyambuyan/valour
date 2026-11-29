"use client";

import { SUPPORTED_LOCALES } from "@/constants";
import { useLocale } from "@/hooks";
import { cn } from "@/lib/utils";

export interface LocaleSwitcherProps {
  className?: string;
}

/**
 * Interactive MN / EN language switcher persisting to both Zustand and a cookie.
 */
export function LocaleSwitcher({ className }: LocaleSwitcherProps) {
  const { locale, setLocale } = useLocale();

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className={cn(
        "inline-flex items-center border border-neutral-300 dark:border-neutral-700",
        className,
      )}
    >
      {SUPPORTED_LOCALES.map((item) => {
        const isActive = locale === item;
        return (
          <button
            key={item}
            type="button"
            onClick={() => setLocale(item)}
            aria-pressed={isActive}
            className={cn(
              "px-2.5 py-1 text-[11px] font-medium tracking-[0.14em] uppercase transition-colors",
              isActive
                ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950"
                : "text-neutral-600 hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-white",
            )}
          >
            {item}
          </button>
        );
      })}
    </div>
  );
}
