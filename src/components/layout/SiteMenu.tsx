"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import Link from "next/link";
import { AUTH_COPY, BAG_COPY, FOOTER_COPY, MENU_COPY } from "@/config";
import { STORE_SOCIAL } from "@/constants";
import { useMounted } from "@/hooks";
import { cn } from "@/lib/utils";
import { useCartStore, useUiStore } from "@/stores";
import type { LocalizedText } from "@/types";
import { useStorefront } from "@/components/storefront/StorefrontProvider";
import { useStoreActions } from "@/components/storefront/useStoreActions";

interface MenuEntry {
  label: LocalizedText;
  count: string;
  caption: LocalizedText;
  captionCount: string;
  preview: string;
  go: () => void;
}

/**
 * Full-screen menu that wipes down from the top. Hovering an entry swaps the
 * product preview on the right (desktop only).
 */
export function SiteMenu() {
  const { t, catalog, viewer } = useStorefront();
  const { goToSection, goTo } = useStoreActions();
  const mounted = useMounted();
  const isOpen = useUiStore((s) => s.isMenuOpen);
  const setMenuOpen = useUiStore((s) => s.setMenuOpen);
  const setCartOpen = useUiStore((s) => s.setCartOpen);
  const bagCount = useCartStore((s) => s.items.reduce((sum, i) => sum + i.quantity, 0));
  const [hovered, setHovered] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, setMenuOpen]);

  const { products, styles } = catalog;
  const firstImage = (list: typeof products) => list.find((p) => p.colors[0]?.imageUrl)?.colors[0]?.imageUrl ?? "";

  const entries: MenuEntry[] = [
    {
      label: MENU_COPY.shopAll,
      count: `(${products.length})`,
      caption: MENU_COPY.shopAll,
      captionCount: `${products.length} ${t(MENU_COPY.pieces)}`,
      preview: firstImage(products.filter((p) => p.isFeatured)) || firstImage(products),
      go: () => goTo("/products"),
    },
    ...styles.map((s) => ({
      label: { en: s.name, mn: s.name },
      count: `(${s.productCount})`,
      caption: { en: s.name, mn: s.name },
      captionCount: `${s.productCount} ${t(MENU_COPY.pieces)}`,
      preview: s.imageUrl ?? firstImage(products.filter((p) => p.style?.slug === s.slug)),
      go: () => goTo(`/products?style=${s.slug}`),
    })),
    {
      label: MENU_COPY.about,
      count: "",
      caption: MENU_COPY.aboutCaption,
      captionCount: t(MENU_COPY.city),
      preview: firstImage(products.slice(1)),
      go: () => goToSection("about"),
    },
  ];

  const active = entries[hovered] ?? entries[0];

  return (
    <div id="site-menu" className={cn("menu", isOpen && "is-open")} inert={!isOpen}>
      <div className="mwrap">
        <nav className="mnav" aria-label={t(MENU_COPY.mainNav)}>
          {entries.map((entry, i) => (
            <button
              key={entry.label.en}
              type="button"
              className="mi"
              onClick={entry.go}
              onMouseEnter={() => setHovered(i)}
              onFocus={() => setHovered(i)}
              style={{ transitionDelay: isOpen ? `${(0.32 + i * 0.06).toFixed(2)}s` : "0s" }}
            >
              <span className="mono mn">{String(i + 1).padStart(2, "0")}</span>
              <span className="mt">{t(entry.label)}</span>
              <span className="mono mc">{entry.count}</span>
            </button>
          ))}
        </nav>

        <div className="mprev hide-m" aria-hidden="true">
          <div className="mpc">
            {entries.map((entry, i) =>
              entry.preview ? (
                <div className="mpi" key={entry.label.en}>
                  <Image src={entry.preview} alt="" fill sizes="340px" className={i === hovered ? "on" : undefined} />
                </div>
              ) : null,
            )}
          </div>
          <div className="mono muted" style={{ display: "flex", justifyContent: "space-between", gap: 12, marginTop: 14 }}>
            <span>{t(active.caption)}</span>
            <span>{active.captionCount}</span>
          </div>
        </div>

        <div className="mfoot">
          <button type="button" className="cap lnk" onClick={() => setCartOpen(true)}>
            {t(BAG_COPY.title)} ({mounted ? bagCount : 0})
          </button>
          <Link className="cap lnk" href={viewer ? "/account" : "/login"} onClick={() => setMenuOpen(false)}>
            {t(viewer ? AUTH_COPY.account : AUTH_COPY.signIn)}
          </Link>
          <a className="cap lnk" href={STORE_SOCIAL.instagram} target="_blank" rel="noreferrer">
            Instagram
          </a>
          <button type="button" className="cap lnk" onClick={() => goToSection("about")}>
            {t(FOOTER_COPY.contact)}
          </button>
          <span className="mono hide-m muted" style={{ marginLeft: "auto" }}>
            Ulaanbaatar, MN — 47.92° N, 106.92° E
          </span>
        </div>
      </div>
    </div>
  );
}
