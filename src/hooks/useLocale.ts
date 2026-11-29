"use client";

import { useRouter } from "next/navigation";
import { DEFAULT_LOCALE } from "@/constants";
import { useUiStore } from "@/stores";
import type { Locale } from "@/types";
import { useMounted } from "./useMounted";

/**
 * Provides the active UI locale (`mn` | `en`) and a toggle/setter that persists
 * to cookies so Server Components can also read the user's locale preference.
 */
export function useLocale(): {
  locale: Locale;
  setLocale: (nextLocale: Locale) => void;
  toggleLocale: () => void;
} {
  const router = useRouter();
  const mounted = useMounted();
  const storeLocale = useUiStore((state) => state.locale);
  const setStoreLocale = useUiStore((state) => state.setLocale);

  const locale = mounted ? storeLocale : DEFAULT_LOCALE;

  const setLocale = (nextLocale: Locale) => {
    setStoreLocale(nextLocale);
    router.refresh();
  };

  const toggleLocale = () => {
    setLocale(locale === "mn" ? "en" : "mn");
  };

  return {
    locale,
    setLocale,
    toggleLocale,
  };
}
