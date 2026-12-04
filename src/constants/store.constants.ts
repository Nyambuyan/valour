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

/**
 * The store's contact links, shown in the footer's Contact column (and the
 * menu's Instagram link). A link stays hidden while it's empty.
 * TODO(owner): add the Facebook page and contact email when they exist.
 */
export const STORE_SOCIAL: { facebook: string; instagram: string; email: string } = {
  facebook: "",
  instagram: "https://www.instagram.com/valour.mn/",
  email: "",
};
