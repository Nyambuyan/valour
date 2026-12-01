"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { LocaleSwitcher } from "@/components/shared";
import Link from "next/link";
import { AUTH_COPY, BAG_COPY, FOOTER_COPY, HEADER_COPY, MENU_COPY } from "@/config";
import { STORE_SOCIAL } from "@/constants";
import { useMounted } from "@/hooks";
import { cn } from "@/lib/utils";
import { useCartStore, useUiStore } from "@/stores";
import type { DepartmentFilter, WardrobeFilter } from "@/stores/ui.store";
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

const pad = (n: number) => String(n).padStart(3, "0");

/**
 * Full-screen menu that wipes down from the top. Hovering an entry swaps the
 * product preview on the right (desktop only).
 */
export function SiteMenu() {
  const { t, catalog, viewer } = useStorefront();
  const { goToSection, goToShop } = useStoreActions();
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

  const { products, wardrobes, liveDrop } = catalog;
  const countWardrobe = (slug: string) => products.filter((p) => p.wardrobe?.slug === slug).length;
  const accessoryCount = products.filter((p) => p.isAccessory).length;
  const featured = products.filter((p) => p.inLiveDrop || p.isFeatured);
  const shop = (w: WardrobeFilter, d: DepartmentFilter = "all") => () => goToShop(w, d);

  const wardrobeCaptions: Record<string, LocalizedText> = {
    "old-money": MENU_COPY.timeless,
    street: MENU_COPY.streetStyle,
  };

  const entries: MenuEntry[] = [
    {
      label: MENU_COPY.newDrop,
      count: liveDrop ? pad(liveDrop.number) : "",
      caption: liveDrop
        ? { mn: `Drop ${pad(liveDrop.number)} — ${liveDrop.name.mn}`, en: `Drop ${pad(liveDrop.number)} — ${liveDrop.name.en}` }
        : MENU_COPY.newDrop,
      captionCount: `${featured.length} ${t(MENU_COPY.newPieces)}`,
      preview: featured.find((p) => p.availability === "PRE_ORDER")?.colors[1]?.imageUrl ?? featured[0]?.colors[0]?.imageUrl ?? "",
      go: () => goToSection("drop"),
    },
    ...wardrobes.map((w) => ({
      label: w.name,
      count: `(${countWardrobe(w.slug)})`,
      caption: wardrobeCaptions[w.slug] ?? w.name,
      captionCount: `${countWardrobe(w.slug)} ${t(MENU_COPY.pieces)}`,
      preview: w.heroImage ?? "",
      go: shop(w.slug),
    })),
    {
      label: MENU_COPY.accessories,
      count: `(${accessoryCount})`,
      caption: MENU_COPY.accessories,
      captionCount: `${accessoryCount} ${t(MENU_COPY.pieces)}`,
      preview: products.find((p) => p.category.slug === "headwear")?.colors[1]?.imageUrl ?? "",
      go: shop("all", "accessories"),
    },
    {
      label: MENU_COPY.about,
      count: "",
      caption: MENU_COPY.aboutCaption,
      captionCount: t(FOOTER_COPY.city).split(",")[0],
      preview: products.find((p) => p.slug === "boxy-logo-tee")?.colors[0]?.imageUrl ?? "",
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
                  <Image src={entry.preview} alt="" fill sizes="340px" unoptimized className={i === hovered ? "on" : undefined} />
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
          <LocaleSwitcher label={t(HEADER_COPY.language)} />
          <span className="mono hide-m muted" style={{ marginLeft: "auto" }}>
            Ulaanbaatar, MN — 47.92° N, 106.92° E
          </span>
        </div>
      </div>
    </div>
  );
}
