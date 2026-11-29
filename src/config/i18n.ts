import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from "@/constants";
import type { Locale, LocalizedText } from "@/types";

export function isSupportedLocale(value: string | undefined | null): value is Locale {
  if (!value) {
    return false;
  }
  return (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

export function resolveLocale(value: string | undefined | null): Locale {
  return isSupportedLocale(value) ? value : DEFAULT_LOCALE;
}

export function pickLocalizedText(text: LocalizedText, locale: Locale): string {
  return text[locale];
}

export const PHASE_ONE_DICTIONARY = {
  brandTagline: {
    mn: "Минималист гудамжны загвар • Улаанбаатар",
    en: "Minimalist Streetwear Atelier • Ulaanbaatar",
  },
  architectureBadge: {
    mn: "ҮЕ ШАТ 01 • АРХИТЕКТУР СУУРЬ",
    en: "PHASE 01 • ARCHITECTURE FOUNDATION",
  },
  storefrontTitle: {
    mn: "Цэвэр хийц, чанартай даавуу, орчин үеийн силуэт.",
    en: "Clean construction, heavyweight textiles, modern silhouette.",
  },
  storefrontSubtitle: {
    mn: "Энэхүү хуудас нь хэрэглэгчийн дэлгүүрийн хэсгийн суурь архитектур бөгөөд үнэ бүгд төгрөгөөр (MNT) бодогдоно.",
    en: "This route shell represents the separated storefront layer with Mongolian Tugrik (MNT) pricing and MN/EN localization foundations.",
  },
  adminLink: {
    mn: "Админ самбар руу шилжих",
    en: "Inspect Admin Boundary",
  },
  apiHealthLink: {
    mn: "Системийн төлөв шалгах",
    en: "Check System Health API",
  },
  sampleItemLabel: {
    mn: "Загвар үнэ (MNT формат):",
    en: "Sample Price Formatting (MNT):",
  },
  adminTitle: {
    mn: "Админ удирдлагын бүс",
    en: "Administration Boundary",
  },
  adminRestrictedTitle: {
    mn: "Хандалт хязгаарлагдсан",
    en: "Authorization Required",
  },
  adminRestrictedDescription: {
    mn: "Админ бүс нь серверийн түвшний баталгаажуулалтаар хамгаалагдсан. Жинхэнэ нэвтрэлтийн систем дараагийн үе шатанд хэрэгжинэ.",
    en: "The admin route group is fail-closed and enforced by server-side authorization guards. Real authentication will be connected in the auth phase.",
  },
  backToStore: {
    mn: "Дэлгүүр рүү буцах",
    en: "Return to Storefront",
  },
} as const satisfies Record<string, LocalizedText>;
