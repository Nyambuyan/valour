"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { Locale, LocalizedText, StorefrontCatalog, StorefrontProduct } from "@/types";

interface StorefrontContextValue {
  locale: Locale;
  catalog: StorefrontCatalog;
  productsById: ReadonlyMap<string, StorefrontProduct>;
  /** Picks the visitor's locale from a `{ mn, en }` pair. */
  t: (text: LocalizedText) => string;
}

const StorefrontContext = createContext<StorefrontContextValue | null>(null);

export interface StorefrontProviderProps {
  locale: Locale;
  catalog: StorefrontCatalog;
  children: ReactNode;
}

/**
 * Makes the cached catalogue and locale available to the storefront's client
 * islands (header menu counts, quick view, bag) without prop-drilling.
 */
export function StorefrontProvider({ locale, catalog, children }: StorefrontProviderProps) {
  const value = useMemo<StorefrontContextValue>(
    () => ({
      locale,
      catalog,
      productsById: new Map(catalog.products.map((p) => [p.id, p])),
      t: (text) => text[locale],
    }),
    [locale, catalog],
  );

  return <StorefrontContext.Provider value={value}>{children}</StorefrontContext.Provider>;
}

export function useStorefront(): StorefrontContextValue {
  const value = useContext(StorefrontContext);
  if (!value) {
    throw new Error("useStorefront must be used inside <StorefrontProvider>");
  }
  return value;
}
