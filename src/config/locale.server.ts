import "server-only";
import { cookies } from "next/headers";
import { resolveLocale } from "@/config/i18n";
import { LOCALE_COOKIE_NAME } from "@/constants";
import type { Locale } from "@/types";

export async function getRequestLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  return resolveLocale(cookieStore.get(LOCALE_COOKIE_NAME)?.value);
}
