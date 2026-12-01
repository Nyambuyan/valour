"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { PDP_COPY, PRODUCT_COPY } from "@/config";
import { cn, formatMnt } from "@/lib/utils";
import { useRecentlyViewedStore, useUiStore } from "@/stores";
import type { StorefrontProduct } from "@/types";
import { departmentLabel, variantsForColor } from "@/components/storefront/product-labels";
import { useStorefront } from "@/components/storefront/StorefrontProvider";
import { useStoreActions } from "@/components/storefront/useStoreActions";
import { WishlistButton } from "@/components/storefront/WishlistButton";

type AddState = "idle" | "busy" | "done";

const ACCORDIONS = [
  { title: PRODUCT_COPY.fitTitle, body: PRODUCT_COPY.fitBody },
  { title: PRODUCT_COPY.deliveryTitle, body: PRODUCT_COPY.deliveryBody },
  { title: PRODUCT_COPY.paymentTitle, body: PRODUCT_COPY.paymentBody },
];

/**
 * Product page purchase area: zoomable gallery (one image per colour, thumbnails
 * switch colour), colour + size pickers, stock status, add to bag / buy now,
 * wishlist, and the size / delivery / payment accordions.
 */
export function ProductPurchase({
  product,
  initialColorKey,
  depositPct,
}: {
  product: StorefrontProduct;
  initialColorKey: string | null;
  depositPct: number | null;
}) {
  const { t } = useStorefront();
  const { addToBag } = useStoreActions();
  const router = useRouter();
  const setCartOpen = useUiStore((s) => s.setCartOpen);
  const record = useRecentlyViewedStore((s) => s.record);

  const initialColor = product.colors.find((c) => c.key === initialColorKey) ?? product.colors[0];
  const [colorId, setColorId] = useState(initialColor?.id ?? "");
  const [imageIndex, setImageIndex] = useState(0);
  const [size, setSize] = useState<string | null>(product.sizes.length === 1 ? product.sizes[0] : null);
  const [needSize, setNeedSize] = useState(0);
  const [addState, setAddState] = useState<AddState>("idle");
  const [openAccordion, setOpenAccordion] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => record(product.id), [record, product.id]);
  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);

  const color = product.colors.find((c) => c.id === colorId) ?? product.colors[0];
  /** Every image of every colour; thumbnails switch colour as well as image. */
  const gallery = product.colors.flatMap((c) =>
    (c.images.length ? c.images : [{ url: c.imageUrl, alt: c.imageAlt }]).map((img, index) => ({
      colorId: c.id,
      colorName: c.name,
      index,
      url: img.url,
      alt: img.alt,
    })),
  );
  const variants = variantsForColor(product, colorId);
  const selected = variants.find((v) => v.size === size);
  const anyAvailable = variants.some((v) => v.available);
  const name = t(product.name);

  const pickColor = (id: string, index = 0) => {
    setColorId(id);
    setImageIndex(index);
    // Keep the URL shareable without adding history entries.
    const key = product.colors.find((c) => c.id === id)?.key;
    const qs = key && key !== product.colors[0]?.key ? `?color=${key}` : "";
    router.replace(`/products/${product.slug}${qs}`, { scroll: false });
  };

  const availability = !anyAvailable
    ? { cls: "out", label: PRODUCT_COPY.soldOut }
    : product.availability === "PRE_ORDER"
      ? { cls: "po", label: PRODUCT_COPY.preOrder }
      : selected?.lowStock
        ? { cls: "po", label: PRODUCT_COPY.lowStock }
        : { cls: "", label: PRODUCT_COPY.readyStock };

  /** Returns false (and shakes the sizes) when no size is chosen yet. */
  const requireSize = () => {
    if (selected) return true;
    setNeedSize((n) => n + 1);
    return false;
  };

  const onAdd = () => {
    if (addState === "busy" || !requireSize() || !selected) return;
    setAddState("busy");
    timers.current.push(
      window.setTimeout(() => {
        const ok = addToBag(product, selected.id);
        setAddState(ok ? "done" : "idle");
        timers.current.push(window.setTimeout(() => setAddState("idle"), 1900));
      }, 600),
    );
  };

  // Until checkout exists (next section), "Buy now" adds the piece and opens the bag.
  const onBuyNow = () => {
    if (!requireSize() || !selected) return;
    if (addToBag(product, selected.id)) setCartOpen(true);
  };

  const onZoomMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    setZoom({ x: ((e.clientX - rect.left) / rect.width) * 100, y: ((e.clientY - rect.top) / rect.height) * 100 });
  };

  const addLabel =
    addState === "busy"
      ? t(PRODUCT_COPY.adding)
      : addState === "done"
        ? t(PRODUCT_COPY.added)
        : selected
          ? `${t(PRODUCT_COPY.addToBag)} — ${formatMnt(selected.priceMnt)}`
          : t(PRODUCT_COPY.selectSize);

  return (
    <div className="pdp">
      <div className="pgal">
        <div
          className={cn("pstage", zoom && "zooming")}
          onPointerMove={onZoomMove}
          onPointerLeave={() => setZoom(null)}
          style={zoom ? ({ "--zx": `${zoom.x}%`, "--zy": `${zoom.y}%` } as CSSProperties) : undefined}
          title={t(PDP_COPY.zoomHint)}
        >
          {gallery.map((g, i) => (
            <div className="psi" key={`${g.colorId}-${g.index}`}>
              <Image
                src={g.url}
                alt={t(g.alt)}
                fill
                sizes="(max-width: 900px) 100vw, 55vw"
                unoptimized
                priority={i === 0 || (g.colorId === colorId && g.index === imageIndex)}
                className={g.colorId === color?.id && g.index === imageIndex ? "on" : undefined}
              />
            </div>
          ))}
        </div>
        <div className="pthumbs" role="group" aria-label={t(PRODUCT_COPY.colour)}>
          {gallery.map((g) => (
            <button
              key={`${g.colorId}-${g.index}`}
              type="button"
              className={cn("pthumb", g.colorId === colorId && g.index === imageIndex && "on")}
              aria-pressed={g.colorId === colorId && g.index === imageIndex}
              aria-label={`${t(g.colorName)} ${g.index + 1}`}
              onClick={() => pickColor(g.colorId, g.index)}
            >
              <Image src={g.url} alt="" fill sizes="96px" unoptimized />
            </button>
          ))}
        </div>
      </div>

      <div className="pinfo">
        <div className="mono muted">
          {product.wardrobe ? t(product.wardrobe.name) : t(product.category.name)} — {t(departmentLabel(product))}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "flex-start" }}>
          <h1 className="qname" style={{ fontSize: "clamp(26px, 2.6vw, 38px)" }}>
            {name}
          </h1>
          <WishlistButton productId={product.id} productName={name} className="pwish" />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 14, flexWrap: "wrap" }}>
          <span className="tabular-price" style={{ fontSize: 20, fontWeight: 500 }}>
            {formatMnt(selected?.priceMnt ?? product.priceMnt)}
          </span>
          {product.compareAtPriceMnt && product.compareAtPriceMnt > product.priceMnt ? (
            <s className="muted tabular-price">{formatMnt(product.compareAtPriceMnt)}</s>
          ) : null}
          <span className="avail mono">
            <i className={availability.cls} />
            {t(availability.label)}
          </span>
        </div>
        {product.availability === "PRE_ORDER" && depositPct ? (
          <p className="notice" style={{ margin: "18px 0 0" }}>
            {t(PDP_COPY.deposit)} · {depositPct}% {t(PDP_COPY.depositPct)}
          </p>
        ) : null}
        <p style={{ margin: "20px 0 0", fontSize: 15, lineHeight: 1.65, color: "var(--text-secondary)" }}>
          {t(product.description)}
        </p>

        <div className="qlab">
          <span className="mono">
            {t(PRODUCT_COPY.colour)} — {color ? t(color.name) : ""}
          </span>
        </div>
        <div style={{ display: "flex", gap: 2, marginLeft: -9 }}>
          {product.colors.map((c) => (
            <button
              key={c.id}
              type="button"
              className={cn("bsw", c.id === colorId && "on")}
              style={{ backgroundColor: c.hex }}
              aria-label={t(c.name)}
              aria-pressed={c.id === colorId}
              onClick={() => pickColor(c.id)}
            />
          ))}
        </div>

        <div className="qlab">
          <span className="mono">{t(PRODUCT_COPY.size)}</span>
          <span className="mono">{t(PRODUCT_COPY.sizeGuide)}</span>
        </div>
        <div className={cn("szs", needSize > 0 && (needSize % 2 ? "shA" : "shB"))} role="group" aria-label={t(PRODUCT_COPY.size)}>
          {variants.map((v) => (
            <button
              key={v.id}
              type="button"
              className={cn("sz", size === v.size && "on")}
              aria-pressed={size === v.size}
              disabled={!v.available}
              onClick={() => {
                setSize(v.size);
                setNeedSize(0);
              }}
            >
              {v.size}
            </button>
          ))}
        </div>
        {needSize > 0 ? (
          <div className="mono err" role="alert" style={{ marginTop: 12 }}>
            {t(PRODUCT_COPY.chooseSize)}
          </div>
        ) : null}

        <div className="pbuy">
          <button
            type="button"
            className={cn("btn block", addState === "busy" && "busy", addState === "done" && "done")}
            onClick={onAdd}
            disabled={!anyAvailable}
          >
            <span>{anyAvailable ? addLabel : t(PRODUCT_COPY.soldOut)}</span>
            <span className="bar" />
          </button>
          {anyAvailable ? (
            <button type="button" className="btn ghost block" onClick={onBuyNow}>
              <span>{t(PDP_COPY.buyNow)}</span>
            </button>
          ) : null}
        </div>
        <div className="mono muted" style={{ marginTop: 14, textAlign: "center" }}>
          {t(PRODUCT_COPY.payNote)}
        </div>

        <div className="accs">
          {ACCORDIONS.map((a, i) => {
            const on = openAccordion === i;
            return (
              <div className="acc-i" key={a.title.en}>
                <button type="button" className={cn("acc-h", on && "on")} aria-expanded={on} onClick={() => setOpenAccordion(on ? -1 : i)}>
                  <span className="cap">{t(a.title)}</span>
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                    <path d="M6 1v10M1 6h10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                  </svg>
                </button>
                <div className={cn("acc", on && "on")}>
                  <div>
                    <p>{t(a.body)}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
