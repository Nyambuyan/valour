"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { PRODUCT_COPY } from "@/config";
import { cn, formatMnt } from "@/lib/utils";
import { useUiStore } from "@/stores";
import type { StorefrontProduct } from "@/types";
import { departmentLabel, variantsForColor } from "./product-labels";
import { useStorefront } from "./StorefrontProvider";
import { useStoreActions } from "./useStoreActions";

type AddState = "idle" | "busy" | "done";

const ACCORDIONS = [
  { title: PRODUCT_COPY.fitTitle, body: PRODUCT_COPY.fitBody },
  { title: PRODUCT_COPY.deliveryTitle, body: PRODUCT_COPY.deliveryBody },
  { title: PRODUCT_COPY.paymentTitle, body: PRODUCT_COPY.paymentBody },
];

/**
 * Right-hand product drawer: colour + size selection, add to bag, and the
 * size / delivery / payment accordions. Keyed by product so state resets per open.
 */
export function QuickView() {
  const { productsById, t } = useStorefront();
  const quickView = useUiStore((s) => s.quickView);
  // Keep the last opened view rendered (unchanged) while the drawer animates closed;
  // each new open gets a fresh session so selections reset.
  const [shown, setShown] = useState<{ view: NonNullable<typeof quickView>; session: number } | null>(null);
  if (quickView && quickView !== shown?.view) {
    setShown({ view: quickView, session: (shown?.session ?? 0) + 1 });
  }

  const product = shown ? productsById.get(shown.view.productId) : undefined;
  const isOpen = quickView !== null && product !== undefined;

  return (
    <aside
      className={cn("drw qv", isOpen && "is-open")}
      aria-label={t(PRODUCT_COPY.detailsLabel)}
      inert={!isOpen}
    >
      {product && shown ? (
        <QuickViewBody
          key={shown.session}
          product={product}
          initialColorId={shown.view.colorId}
          isOpen={isOpen}
        />
      ) : null}
    </aside>
  );
}

function QuickViewBody({
  product,
  initialColorId,
  isOpen,
}: {
  product: StorefrontProduct;
  initialColorId: string | null;
  isOpen: boolean;
}) {
  const { t } = useStorefront();
  const { addToBag } = useStoreActions();
  const closeOverlays = useUiStore((s) => s.closeOverlays);
  const closeRef = useRef<HTMLButtonElement>(null);

  const [colorId, setColorId] = useState(initialColorId ?? product.colors[0]?.id ?? "");
  const [size, setSize] = useState<string | null>(product.sizes.length === 1 ? product.sizes[0] : null);
  const [needSize, setNeedSize] = useState(0);
  const [addState, setAddState] = useState<AddState>("idle");
  const [openAccordion, setOpenAccordion] = useState(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    if (isOpen) closeRef.current?.focus({ preventScroll: true });
  }, [isOpen]);
  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);

  const color = product.colors.find((c) => c.id === colorId) ?? product.colors[0];
  const variants = variantsForColor(product, colorId);
  const selected = variants.find((v) => v.size === size);
  const anyAvailable = variants.some((v) => v.available);

  const availability = !anyAvailable
    ? { cls: "out", label: PRODUCT_COPY.soldOut }
    : product.availability === "PRE_ORDER"
      ? { cls: "po", label: PRODUCT_COPY.preOrder }
      : selected?.lowStock
        ? { cls: "po", label: PRODUCT_COPY.lowStock }
        : { cls: "", label: PRODUCT_COPY.readyStock };

  const onAdd = () => {
    if (addState === "busy") return;
    if (!selected) {
      setNeedSize((n) => n + 1);
      return;
    }
    setAddState("busy");
    // Short "Adding…" beat from the design before confirming.
    timers.current.push(
      window.setTimeout(() => {
        const ok = addToBag(product, selected.id);
        setAddState(ok ? "done" : "idle");
        timers.current.push(window.setTimeout(() => setAddState("idle"), 1900));
      }, 750),
    );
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
    <>
      <div className="dtop">
        <span className="mono muted">{product.styleCode.replaceAll("-", " / ")}</span>
        <button ref={closeRef} type="button" className="xbtn" onClick={closeOverlays} aria-label={t(PRODUCT_COPY.close)}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path d="M1.5 1.5l11 11M12.5 1.5l-11 11" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <div className="qstage">
        {product.colors.map((c, i) => (
          <div className="qsi" key={c.id}>
            <Image
              src={c.imageUrl}
              alt={t(c.imageAlt)}
              fill
              sizes="(max-width: 760px) 100vw, 470px"
              unoptimized
              priority={i === 0}
              className={c.id === color?.id ? "on" : undefined}
            />
          </div>
        ))}
      </div>

      <div className="qbody">
        <div className="mono muted">
          {product.wardrobe ? t(product.wardrobe.name) : t(product.category.name)} — {t(departmentLabel(product))}
        </div>
        <h2 className="qname">{t(product.name)}</h2>
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 12 }}>
          <span className="tabular-price" style={{ fontSize: 16, fontWeight: 500 }}>
            {formatMnt(product.priceMnt)}
          </span>
          <span className="avail mono">
            <i className={availability.cls} />
            {t(availability.label)}
          </span>
        </div>
        <p style={{ margin: "18px 0 0", fontSize: 14, lineHeight: 1.6, color: "var(--text-secondary)" }}>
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
              onClick={() => setColorId(c.id)}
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

        <button
          type="button"
          className={cn("btn block", addState === "busy" && "busy", addState === "done" && "done")}
          style={{ marginTop: 26 }}
          onClick={onAdd}
          disabled={!anyAvailable}
        >
          <span>{anyAvailable ? addLabel : t(PRODUCT_COPY.soldOut)}</span>
          <span className="bar" />
        </button>
        <div className="mono muted" style={{ marginTop: 14, textAlign: "center" }}>
          {t(PRODUCT_COPY.payNote)}
        </div>

        <div className="accs">
          {ACCORDIONS.map((a, i) => {
            const on = openAccordion === i;
            return (
              <div className="acc-i" key={a.title.en}>
                <button
                  type="button"
                  className={cn("acc-h", on && "on")}
                  aria-expanded={on}
                  onClick={() => setOpenAccordion(on ? -1 : i)}
                >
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
    </>
  );
}
