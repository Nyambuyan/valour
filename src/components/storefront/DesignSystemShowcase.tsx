"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { PriceDisplay } from "@/components/shared";
import { ProductCard } from "@/components/storefront/ProductCard";
import {
  Badge,
  BodyText,
  Button,
  Card,
  DisplayHeading,
  EmptyState,
  ErrorState,
  Eyebrow,
  Input,
  Modal,
  MonoMeta,
  ProductGridSkeleton,
  SectionHeading,
  Select,
} from "@/components/ui";
import { UI_DICTIONARY, pickLocalizedText } from "@/config";
import { ADMIN_ROUTES, API_ROUTES } from "@/constants";
import { toast, useCartStore, useUiStore } from "@/stores";
import type { Locale, ProductCardData, SelectOption } from "@/types";

interface DesignSystemShowcaseProps {
  locale: Locale;
}

const SHOWCASE_PRODUCTS: readonly (ProductCardData & {
  categoryKey: "hoodies" | "outerwear" | "trousers";
  description: { mn: string; en: string };
})[] = [
  {
    id: "prod-hoodie-01",
    slug: "heavyweight-washed-hoodie",
    categoryKey: "hoodies",
    name: {
      mn: "Зузаан нэхмэл малгайтай цамц",
      en: "Heavyweight Boxy Hoodie",
    },
    category: {
      mn: "Сүлжмэл / Knitwear",
      en: "Knitwear",
    },
    description: {
      mn: "480 г/м² органик хөвөн даавуу, сул мөртэй минимал эсгүүр.",
      en: "480 GSM organic cotton fleece with dropped shoulders and enzyme wash.",
    },
    priceMnt: 289000,
    primaryImage: {
      url: "/images/editorial/product-hoodie.jpg",
      alt: {
        mn: "Зузаан саарал малгайтай цамц",
        en: "Washed charcoal heavyweight boxy hoodie studio shot",
      },
      width: 900,
      height: 1200,
    },
    badge: { mn: "Шинэ", en: "New" },
    inStock: true,
    variants: [
      { id: "var-hoodie-s", label: "S", sku: "HD-01-S", inStock: true },
      { id: "var-hoodie-m", label: "M", sku: "HD-01-M", inStock: true },
      { id: "var-hoodie-l", label: "L", sku: "HD-01-L", inStock: true },
      { id: "var-hoodie-xl", label: "XL", sku: "HD-01-XL", inStock: false },
    ],
  },
  {
    id: "prod-jacket-02",
    slug: "cropped-nylon-bomber",
    categoryKey: "outerwear",
    name: {
      mn: "Богино эсгүүртэй нейлон хүрэм",
      en: "Cropped Technical Bomber",
    },
    category: {
      mn: "Гадуур хувцас / Outerwear",
      en: "Outerwear",
    },
    description: {
      mn: "Ус нэвтрүүлдэггүй матт нейлон, хоёр талын металл цахилгаантай.",
      en: "Water-repellent matte Japanese nylon with two-way gunmetal zip.",
    },
    priceMnt: 420000,
    compareAtPriceMnt: 480000,
    primaryImage: {
      url: "/images/editorial/product-jacket.jpg",
      alt: {
        mn: "Хар богино нейлон хүрэм",
        en: "Matte black cropped technical nylon bomber studio shot",
      },
      width: 900,
      height: 1200,
    },
    badge: { mn: "Хязгаарлагдмал", en: "Limited" },
    inStock: true,
    variants: [
      { id: "var-jacket-s", label: "S", sku: "JK-02-S", inStock: true },
      { id: "var-jacket-m", label: "M", sku: "JK-02-M", inStock: true },
      { id: "var-jacket-l", label: "L", sku: "JK-02-L", inStock: true },
    ],
  },
  {
    id: "prod-trousers-03",
    slug: "wide-pleated-wool-trouser",
    categoryKey: "trousers",
    name: {
      mn: "Өргөн загварын ноосон өмд",
      en: "Wide Pleated Wool Trouser",
    },
    category: {
      mn: "Өмд / Trousers",
      en: "Trousers",
    },
    description: {
      mn: "Нарийн нугалаастай, чөлөөт уналттай ноос холимог өмд.",
      en: "Double-pleated relaxed drape crafted from brushed wool-blend twill.",
    },
    priceMnt: 265000,
    primaryImage: {
      url: "/images/editorial/product-trousers.jpg",
      alt: {
        mn: "Саарал өргөн ноосон өмд",
        en: "Wide-leg pleated charcoal wool-blend trousers studio shot",
      },
      width: 900,
      height: 1200,
    },
    inStock: true,
    variants: [
      { id: "var-trousers-s", label: "S", sku: "TR-03-S", inStock: true },
      { id: "var-trousers-m", label: "M", sku: "TR-03-M", inStock: true },
      { id: "var-trousers-l", label: "L", sku: "TR-03-L", inStock: false },
    ],
  },
];

const COLOR_TOKENS = [
  { name: "Canvas", cssVar: "--bg-canvas", hex: "#FFFFFF / #09090B" },
  { name: "Surface", cssVar: "--bg-surface", hex: "#FAFAFA / #111113" },
  { name: "Muted", cssVar: "--bg-muted", hex: "#F2F2F3 / #1C1C20" },
  { name: "Hairline", cssVar: "--border-hairline", hex: "#E4E4E7 / #27272A" },
  { name: "Primary Ink", cssVar: "--text-primary", hex: "#09090B / #FAFAFA" },
  { name: "Secondary Ink", cssVar: "--text-secondary", hex: "#52525B / #A1A1AA" },
] as const;

export function DesignSystemShowcase({ locale }: DesignSystemShowcaseProps) {
  const addItem = useCartStore((state) => state.addItem);
  const setCartOpen = useUiStore((state) => state.setCartOpen);

  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortBy, setSortBy] = useState("featured");
  const [showSkeletonPreview, setShowSkeletonPreview] = useState(false);

  const [quickViewProduct, setQuickViewProduct] = useState<
    (typeof SHOWCASE_PRODUCTS)[number] | null
  >(null);
  const [quickViewVariantId, setQuickViewVariantId] = useState("");
  const [specModalOpen, setSpecModalOpen] = useState(false);

  const [contactEmail, setContactEmail] = useState("");
  const [preferredLanguage, setPreferredLanguage] = useState<string>(locale);
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const categoryOptions: readonly SelectOption[] = [
    { value: "all", label: locale === "mn" ? "Бүх ангилал" : "All Categories" },
    { value: "hoodies", label: locale === "mn" ? "Сүлжмэл" : "Knitwear" },
    { value: "outerwear", label: locale === "mn" ? "Гадуур хувцас" : "Outerwear" },
    { value: "trousers", label: locale === "mn" ? "Өмд" : "Trousers" },
  ];

  const sortOptions: readonly SelectOption[] = [
    { value: "featured", label: locale === "mn" ? "Онцолсон" : "Featured" },
    { value: "price-asc", label: locale === "mn" ? "Үнэ: Багаас их рүү" : "Price: Low to High" },
    { value: "price-desc", label: locale === "mn" ? "Үнэ: Ихээс бага руу" : "Price: High to Low" },
  ];

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = SHOWCASE_PRODUCTS.filter((item) => {
      const matchesCategory =
        categoryFilter === "all" || item.categoryKey === categoryFilter;
      if (!matchesCategory) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        item.name.en.toLowerCase().includes(query) ||
        item.name.mn.toLowerCase().includes(query) ||
        item.category.en.toLowerCase().includes(query) ||
        item.category.mn.toLowerCase().includes(query)
      );
    });

    if (sortBy === "price-asc") {
      return [...list].sort((a, b) => a.priceMnt - b.priceMnt);
    }
    if (sortBy === "price-desc") {
      return [...list].sort((a, b) => b.priceMnt - a.priceMnt);
    }
    return list;
  }, [searchQuery, categoryFilter, sortBy]);

  const handleQuickAdd = (product: ProductCardData, variantId: string) => {
    addItem({
      productId: product.id,
      variantId,
      quantity: 1,
    });
    toast.success(
      pickLocalizedText(UI_DICTIONARY.product.addedToast, locale),
      `${pickLocalizedText(product.name, locale)} (${variantId})`,
    );
    setCartOpen(true);
  };

  const handleOpenQuickView = (product: ProductCardData) => {
    const matched = SHOWCASE_PRODUCTS.find((item) => item.id === product.id);
    if (!matched) {
      return;
    }
    const firstInStock = matched.variants.find((variant) => variant.inStock);
    setQuickViewVariantId(firstInStock?.id ?? matched.variants[0]?.id ?? "");
    setQuickViewProduct(matched);
  };

  const handleResetFilters = () => {
    setSearchQuery("");
    setCategoryFilter("all");
    setSortBy("featured");
  };

  const handleDemoFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = contactEmail.trim();

    if (!trimmed || !trimmed.includes("@") || !trimmed.includes(".")) {
      setFormError(
        locale === "mn"
          ? "Хүчинтэй имэйл хаяг оруулна уу."
          : "Please enter a valid email address.",
      );
      toast.error(
        locale === "mn" ? "Маягтын алдаа" : "Validation Failed",
        locale === "mn"
          ? "Имэйл хаягаа шалгана уу."
          : "Check the highlighted field before submitting.",
      );
      return;
    }

    setFormError(undefined);
    setIsSubmitting(true);
    window.setTimeout(() => {
      setIsSubmitting(false);
      setContactEmail("");
      toast.success(
        locale === "mn" ? "Амжилттай баталгаажлаа" : "Preferences Saved",
        `${trimmed} (${preferredLanguage.toUpperCase()})`,
      );
    }, 350);
  };

  return (
    <div className="space-y-20">
      {/* Editorial Hero Section */}
      <section className="grid items-stretch gap-8 border-b border-[var(--border-hairline)] pb-14 lg:grid-cols-12">
        <div className="relative aspect-[16/10] w-full overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-muted)] lg:col-span-7 lg:aspect-auto lg:min-h-[460px]">
          <Image
            src="/images/editorial/hero-editorial.jpg"
            alt={
              locale === "mn"
                ? "Минималист гудамжны загварын зураг авалт"
                : "Minimalist streetwear campaign photography in concrete gallery"
            }
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 58vw"
            className="object-cover"
          />
          <div className="absolute top-4 left-4">
            <Badge variant="default">
              {locale === "mn"
                ? "ҮЕ ШАТ 02 • ДИЗАЙН СИСТЕМ"
                : "PHASE 02 • DESIGN SYSTEM"}
            </Badge>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-8 lg:col-span-5 lg:py-4">
          <div className="space-y-5">
            <Eyebrow>
              {locale === "mn"
                ? "ЦУГЛУУЛГА 01 / УЛААНБААТАР"
                : "COLLECTION 01 / ULAANBAATAR"}
            </Eyebrow>
            <DisplayHeading size="lg">
              {locale === "mn"
                ? "Хэлбэр, бүтэц ба чимээгүй минимализм."
                : "Form, structure, and quiet minimalism."}
            </DisplayHeading>
            <BodyText size="md">
              {locale === "mn"
                ? "Хар, цагаан, саарал өнгөний тэнцвэр, цэвэр тирограф болон MNT үнийн формат дээр суурилсан дахин ашиглагдах UI систем."
                : "A monochrome editorial design system built with strict TypeScript primitives, responsive layouts, and Mongolian Tugrik (MNT) pricing."}
            </BodyText>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href="#lookbook"
              className="ease-editorial inline-flex h-11 items-center justify-center border border-[var(--accent-solid)] bg-[var(--accent-solid)] px-6 text-xs font-medium tracking-[0.16em] text-[var(--accent-contrast)] uppercase transition-opacity hover:opacity-88"
            >
              {locale === "mn" ? "Бүтээгдэхүүний карт" : "Explore Components"}
            </a>
            <Button
              variant="outline"
              onClick={() => setSpecModalOpen(true)}
            >
              {locale === "mn" ? "Системийн модал" : "Open Spec Modal"}
            </Button>
          </div>
        </div>
      </section>

      {/* Interactive Product Cards + Filter + Skeleton Section */}
      <section id="lookbook" className="space-y-8 scroll-mt-24">
        <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-hairline)] pb-6 md:flex-row md:items-end">
          <div className="space-y-2">
            <Eyebrow>01 / Editorial Grid</Eyebrow>
            <SectionHeading size="lg">
              {locale === "mn"
                ? "Бүтээгдэхүүний карт ба шүүлтүүр"
                : "Product Cards & Interactive Filtering"}
            </SectionHeading>
          </div>

          <Button
            variant={showSkeletonPreview ? "primary" : "outline"}
            size="sm"
            onClick={() => setShowSkeletonPreview((prev) => !prev)}
          >
            {showSkeletonPreview
              ? locale === "mn"
                ? "Карт харах"
                : "Show Cards"
              : locale === "mn"
                ? "Skeleton харах"
                : "Preview Skeleton"}
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            label={locale === "mn" ? "Хайлт" : "Search"}
            placeholder={
              locale === "mn" ? "Хувцас хайх..." : "Search garments..."
            }
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            containerClassName="lg:col-span-2"
          />
          <Select
            label={locale === "mn" ? "Ангилал" : "Category"}
            options={categoryOptions}
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
          />
          <Select
            label={locale === "mn" ? "Эрэмбэ" : "Sort"}
            options={sortOptions}
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
          />
        </div>

        {showSkeletonPreview ? (
          <ProductGridSkeleton count={3} />
        ) : filteredProducts.length === 0 ? (
          <EmptyState
            title={
              locale === "mn"
                ? "Тохирох загвар олдсонгүй"
                : "No matching pieces found"
            }
            description={
              locale === "mn"
                ? "Хайлтын үг эсвэл ангиллаа өөрчилж дахин оролдоно уу."
                : "Adjust your search term or category filter to view available pieces."
            }
            action={
              <Button variant="outline" size="sm" onClick={handleResetFilters}>
                {locale === "mn" ? "Шүүлтүүр цэвэрлэх" : "Reset Filters"}
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProducts.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                locale={locale}
                priority={index === 0}
                onQuickView={handleOpenQuickView}
                onQuickAdd={handleQuickAdd}
              />
            ))}
          </div>
        )}
      </section>

      {/* Design Tokens, Typography, Buttons, Inputs, Toasts */}
      <section className="space-y-10 border-t border-[var(--border-hairline)] pt-14">
        <div className="space-y-2">
          <Eyebrow>02 / Foundations & Primitives</Eyebrow>
          <SectionHeading size="lg">
            {locale === "mn"
              ? "Өнгөний токен, товч ба маягтын элементүүд"
              : "Tokens, Controls & Feedback States"}
          </SectionHeading>
        </div>

        {/* Color Tokens */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {COLOR_TOKENS.map((token) => (
            <div
              key={token.name}
              className="border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3"
            >
              <div
                className="mb-3 h-14 w-full border border-[var(--border-hairline)]"
                style={{ backgroundColor: `var(${token.cssVar})` }}
              />
              <p className="font-mono text-[11px] font-medium tracking-wider uppercase">
                {token.name}
              </p>
              <p className="mt-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                {token.hex}
              </p>
            </div>
          ))}
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          {/* Buttons & Toast Triggers */}
          <Card className="space-y-6">
            <div className="space-y-1">
              <Eyebrow>Buttons & Toast Notifications</Eyebrow>
              <BodyText size="sm">
                {locale === "mn"
                  ? "Товч бүр бодит мэдэгдэл эсвэл drawer/modal үйлдэл гүйцэтгэнэ."
                  : "Every button dispatches a live toast notification or opens an overlay."}
              </BodyText>
            </div>

            <div className="flex flex-wrap gap-3">
              <Button
                variant="primary"
                onClick={() =>
                  toast.success(
                    locale === "mn" ? "Амжилттай" : "Success",
                    locale === "mn"
                      ? "Системийн мэдэгдэл амжилттай ажиллаж байна."
                      : "Success toast notification triggered.",
                  )
                }
              >
                Primary / Success Toast
              </Button>
              <Button
                variant="secondary"
                onClick={() =>
                  toast.info(
                    locale === "mn" ? "Мэдээлэл" : "Notice",
                    locale === "mn"
                      ? "Захиалгын шинэчлэлт."
                      : "Informational editorial toast.",
                  )
                }
              >
                Secondary / Info
              </Button>
              <Button
                variant="outline"
                onClick={() => setCartOpen(true)}
              >
                {locale === "mn" ? "Сагс нээх (Drawer)" : "Open Bag Drawer"}
              </Button>
              <Button
                variant="ghost"
                onClick={() =>
                  toast.warning(
                    locale === "mn" ? "Анхааруулга" : "Low Stock Warning",
                    locale === "mn"
                      ? "Сүүлийн цөөн ширхэг үлдлээ."
                      : "Limited units remaining in stock.",
                  )
                }
              >
                Ghost / Warning
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() =>
                  toast.error(
                    locale === "mn" ? "Алдаа" : "Action Blocked",
                    locale === "mn"
                      ? "Төлбөрийн баталгаажуулалт шаардлагатай."
                      : "Error state toast demonstration.",
                  )
                }
              >
                Danger / Error
              </Button>
            </div>

            <ErrorState
              title={
                locale === "mn"
                  ? "Алдааны төлөвийн жишээ"
                  : "Inline Error State Component"
              }
              description={
                locale === "mn"
                  ? "Дахин оролдох товч нь бодит notification үүсгэнэ."
                  : "Retry button triggers a live diagnostic toast."
              }
              retryLabel={locale === "mn" ? "Дахин оролдох" : "Retry Check"}
              onRetry={() =>
                toast.info(
                  locale === "mn" ? "Шалгаж байна" : "Retry Triggered",
                  locale === "mn"
                    ? "Дахин холбогдох хүсэлт илгээгдлээ."
                    : "Error recovery handler executed.",
                )
              }
            />
          </Card>

          {/* Controlled Form Controls */}
          <Card className="space-y-6">
            <div className="space-y-1">
              <Eyebrow>Input & Select Controls</Eyebrow>
              <BodyText size="sm">
                {locale === "mn"
                  ? "Хүртээмжтэй шошго, баталгаажуулалт ба алдааны төлөв."
                  : "Accessible form inputs with live validation and error feedback."}
              </BodyText>
            </div>

            <form onSubmit={handleDemoFormSubmit} noValidate className="space-y-4">
              <Input
                label={locale === "mn" ? "Имэйл хаяг" : "Email Address"}
                type="email"
                required
                placeholder="name@example.com"
                value={contactEmail}
                onChange={(event) => {
                  setContactEmail(event.target.value);
                  if (formError) {
                    setFormError(undefined);
                  }
                }}
                error={formError}
                hint={
                  locale === "mn"
                    ? "Буруу имэйл оруулбал алдааны төлөв харагдана."
                    : "Submit empty or invalid email to inspect the validation error state."
                }
              />

              <Select
                label={locale === "mn" ? "Хэлний сонголт" : "Preferred Language"}
                value={preferredLanguage}
                onChange={(event) => setPreferredLanguage(event.target.value)}
                options={[
                  { value: "mn", label: "Монгол (MN)" },
                  { value: "en", label: "English (EN)" },
                ]}
              />

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <MonoMeta>MNT / {locale.toUpperCase()}</MonoMeta>
                <Button type="submit" isLoading={isSubmitting}>
                  {locale === "mn" ? "Хадгалах" : "Validate & Submit"}
                </Button>
              </div>
            </form>

            <div className="flex flex-wrap gap-3 border-t border-[var(--border-hairline)] pt-5">
              <Link
                href={ADMIN_ROUTES.dashboard}
                className="font-mono text-[11px] tracking-[0.16em] text-[var(--text-secondary)] uppercase underline underline-offset-4 transition-colors hover:text-[var(--text-primary)]"
              >
                /admin Boundary
              </Link>
              <Link
                href={API_ROUTES.health}
                className="font-mono text-[11px] tracking-[0.16em] text-[var(--text-secondary)] uppercase underline underline-offset-4 transition-colors hover:text-[var(--text-primary)]"
              >
                /api/health
              </Link>
            </div>
          </Card>
        </div>
      </section>

      {/* Product Quick View Modal */}
      <Modal
        open={Boolean(quickViewProduct)}
        onClose={() => setQuickViewProduct(null)}
        title={
          quickViewProduct
            ? pickLocalizedText(quickViewProduct.name, locale)
            : ""
        }
        description={
          quickViewProduct
            ? pickLocalizedText(quickViewProduct.category, locale)
            : undefined
        }
        size="lg"
      >
        {quickViewProduct ? (
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="relative aspect-[3/4] w-full overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-muted)]">
              <Image
                src={quickViewProduct.primaryImage.url}
                alt={pickLocalizedText(quickViewProduct.primaryImage.alt, locale)}
                fill
                sizes="(max-width: 640px) 90vw, 380px"
                className="object-cover"
              />
            </div>

            <div className="flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <PriceDisplay
                  amountMnt={quickViewProduct.priceMnt}
                  locale={locale}
                  showCode
                  className="text-xl font-medium"
                />
                <BodyText size="md">
                  {pickLocalizedText(quickViewProduct.description, locale)}
                </BodyText>

                <div className="space-y-2 pt-2">
                  <Eyebrow>
                    {pickLocalizedText(UI_DICTIONARY.product.selectSize, locale)}
                  </Eyebrow>
                  <div className="flex flex-wrap gap-2">
                    {quickViewProduct.variants.map((variant) => {
                      const active = variant.id === quickViewVariantId;
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          disabled={!variant.inStock}
                          onClick={() => setQuickViewVariantId(variant.id)}
                          className={`min-w-11 cursor-pointer border px-3 py-2 font-mono text-xs uppercase transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
                            active
                              ? "border-[var(--border-strong)] bg-[var(--accent-solid)] text-[var(--accent-contrast)]"
                              : "border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
                          }`}
                        >
                          {variant.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <Button
                fullWidth
                disabled={!quickViewVariantId}
                onClick={() => {
                  handleQuickAdd(quickViewProduct, quickViewVariantId);
                  setQuickViewProduct(null);
                }}
              >
                {pickLocalizedText(UI_DICTIONARY.product.addToBag, locale)}
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Architecture & Typography Spec Modal */}
      <Modal
        open={specModalOpen}
        onClose={() => setSpecModalOpen(false)}
        title={
          locale === "mn"
            ? "Дизайн системийн тодорхойлолт"
            : "Design System Specifications"
        }
        description="Phase 02 — Monochrome Editorial UI Kit"
        size="md"
        footer={
          <div className="flex justify-end">
            <Button size="sm" onClick={() => setSpecModalOpen(false)}>
              {locale === "mn" ? "Хаах" : "Close"}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1 border-b border-[var(--border-hairline)] pb-3">
            <Eyebrow>Palette</Eyebrow>
            <BodyText size="sm">
              Black (`#09090B`), pure white (`#FFFFFF`), and neutral architectural grays (`#FAFAFA`, `#F2F2F3`, `#E4E4E7`, `#71717A`).
            </BodyText>
          </div>
          <div className="space-y-1 border-b border-[var(--border-hairline)] pb-3">
            <Eyebrow>Typography</Eyebrow>
            <BodyText size="sm">
              Geist Sans + Geist Mono with Latin & Cyrillic subsets (`mn` / `en`), tabular numerals for MNT pricing.
            </BodyText>
          </div>
          <div className="space-y-1">
            <Eyebrow>Components</Eyebrow>
            <BodyText size="sm">
              Typography, Button, Input, Select, Badge, Card, Modal, Drawer, Skeleton, Toast, ProductCard, Navbar, Footer, CartDrawer.
            </BodyText>
          </div>
        </div>
      </Modal>
    </div>
  );
}
