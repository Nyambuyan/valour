"use client";

import { Fragment } from "react";
import { SUPPORTED_LOCALES } from "@/constants";
import { useLocale } from "@/hooks";
import { cn } from "@/lib/utils";

export interface LocaleSwitcherProps {
  className?: string;
  label?: string;
}

/**
 * "mn / en" mono toggle. Persists to a cookie so Server Components render the
 * chosen language, then refreshes the route.
 */
export function LocaleSwitcher({ className, label = "Language" }: LocaleSwitcherProps) {
  const { locale, setLocale } = useLocale();

  return (
    <div role="group" aria-label={label} className={cn("mono", className)} style={{ display: "flex", gap: 8 }}>
      {SUPPORTED_LOCALES.map((item, i) => (
        <Fragment key={item}>
          {i > 0 ? (
            <span aria-hidden="true" className="muted">
              /
            </span>
          ) : null}
          <button
            type="button"
            aria-pressed={locale === item}
            onClick={() => setLocale(item)}
            className={locale === item ? undefined : "muted"}
          >
            {item}
          </button>
        </Fragment>
      ))}
    </div>
  );
}
