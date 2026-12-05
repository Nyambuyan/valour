import "server-only";
import { DEFAULT_LOCALE } from "@/constants";
import type { Locale } from "@/types";

/**
 * The website is English only (the old mn/en switch was removed). The QPay
 * payment page and customer emails use Mongolian explicitly instead.
 */
export async function getRequestLocale(): Promise<Locale> {
  return DEFAULT_LOCALE;
}
