import type { CurrencyCode, Locale, StoreNavigationItem } from "@/types";

export const STORE_NAME = "VALOUR" as const;

export const DEFAULT_CURRENCY: CurrencyCode = "MNT";
export const CURRENCY_SYMBOL = "₮" as const;

export const SUPPORTED_LOCALES: readonly Locale[] = ["mn", "en"] as const;
export const DEFAULT_LOCALE: Locale = "mn";
export const LOCALE_COOKIE_NAME = "valour_locale" as const;

export const DEFAULT_PAGE_SIZE = 24;
export const MAX_PAGE_SIZE = 100;

export const STORE_NAVIGATION_ITEMS: readonly StoreNavigationItem[] = [
  {
    href: "/",
    label: { mn: "Нүүр", en: "Home" },
  },
  {
    href: "/products",
    label: { mn: "Бүтээгдэхүүн", en: "Shop" },
  },
  {
    href: "/collections",
    label: { mn: "Цуглуулга", en: "Collections" },
  },
] as const;

/** Public social profiles. Replace with the store's real handles before launch. */
export const STORE_SOCIAL = {
  instagram: "https://www.instagram.com/",
} as const;
