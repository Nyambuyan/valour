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

export const UI_DICTIONARY = {
  nav: {
    menuOpen: { mn: "Цэс нээх", en: "Open navigation menu" },
    menuClose: { mn: "Цэс хаах", en: "Close navigation menu" },
    cart: { mn: "Сагс", en: "Bag" },
    account: { mn: "Бүртгэл", en: "Account" },
    admin: { mn: "Админ", en: "Admin" },
    currencyLabel: { mn: "Валют: MNT (₮)", en: "Currency: MNT (₮)" },
  },
  cart: {
    title: { mn: "Таны сагс", en: "Shopping Bag" },
    subtitle: {
      mn: "Эцсийн үнэ, хөнгөлөлт болон үлдэгдэл сервер дээр баталгаажна.",
      en: "Final MNT pricing, discounts, and stock are verified server-side.",
    },
    emptyTitle: { mn: "Таны сагс хоосон байна", en: "Your bag is empty" },
    emptyDescription: {
      mn: "Загваруудаас сонгон сагсандаа нэмнэ үү.",
      en: "Select garments from the lookbook to populate your bag.",
    },
    clearAll: { mn: "Сагс хоослох", en: "Clear Bag" },
    remove: { mn: "Хасах", en: "Remove" },
    quantity: { mn: "Тоо", en: "Qty" },
    checkoutNotice: {
      mn: "Төлбөрийн систем (QPay) болон захиалгын баталгаажуулалт дараагийн үе шатанд холбогдоно.",
      en: "Server-verified checkout and QPay payment flow will connect in the checkout phase.",
    },
  },
  product: {
    quickView: { mn: "Дэлгэрэнгүй", en: "Quick View" },
    addToBag: { mn: "Сагсанд нэмэх", en: "Add to Bag" },
    soldOut: { mn: "Дууссан", en: "Sold Out" },
    selectSize: { mn: "Хэмжээ сонгох", en: "Select Size" },
    addedToast: { mn: "Сагсанд нэмэгдлээ", en: "Added to bag" },
    removedToast: { mn: "Сагснаас хасагдлаа", en: "Removed from bag" },
    clearedToast: { mn: "Сагс цэвэрлэгдлээ", en: "Bag cleared" },
  },
  footer: {
    navigationHeading: { mn: "Навигаци", en: "Navigation" },
    systemHeading: { mn: "Систем", en: "Architecture" },
    currencyHeading: { mn: "Төлбөр ба Валют", en: "Currency & Locale" },
    rights: {
      mn: "Бүх үнэ Монгол төгрөгөөр (MNT).",
      en: "All prices denominated in Mongolian Tugrik (MNT).",
    },
  },
} as const;
