"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AUTH_COPY, HEADER_COPY, SEARCH_COPY } from "@/config";
import { LocaleSwitcher } from "@/components/shared";
import { useMounted } from "@/hooks";
import { cn } from "@/lib/utils";
import { useCartStore, useUiStore } from "@/stores";
import { useStorefront } from "@/components/storefront/StorefrontProvider";
import { useStoreActions } from "@/components/storefront/useStoreActions";

/**
 * Sticky header: burger · centred logo · language + bag. Turns frosted after 24px
 * of scroll and slides away while scrolling down (back on scroll up), per the design.
 */
export function SiteHeader() {
  const { t, viewer } = useStorefront();
  const { goToSection } = useStoreActions();
  const mounted = useMounted();
  const isMenuOpen = useUiStore((s) => s.isMenuOpen);
  const toggleMenu = useUiStore((s) => s.toggleMenu);
  const setCartOpen = useUiStore((s) => s.setCartOpen);
  const setSearchOpen = useUiStore((s) => s.setSearchOpen);
  const bagCount = useCartStore((s) => s.items.reduce((sum, item) => sum + item.quantity, 0));

  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);

  useEffect(() => {
    lastY.current = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const dy = y - lastY.current;
      lastY.current = y;
      setScrolled(y > 24);
      setHidden((prev) => (y < 180 ? false : dy > 4 ? true : dy < -4 ? false : prev));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "hdr",
        scrolled && "is-scrolled",
        hidden && !isMenuOpen && "is-hidden",
        isMenuOpen && "is-menu",
      )}
    >
      <div className="hin">
        <div style={{ display: "flex", alignItems: "center" }}>
          <button
            type="button"
            className={cn("burger", isMenuOpen && "is-open")}
            onClick={toggleMenu}
            aria-label={t(isMenuOpen ? HEADER_COPY.closeMenu : HEADER_COPY.openMenu)}
            aria-expanded={isMenuOpen}
            aria-controls="site-menu"
          >
            <span />
            <span />
            <span />
          </button>
        </div>

        <Link
          className="logo"
          href="/"
          aria-label={t(HEADER_COPY.backToTop)}
          onClick={(e) => {
            e.preventDefault();
            goToSection("top");
          }}
        >
          <Image src="/images/valour/logo.svg" alt="Valour" width={190} height={19} priority unoptimized style={{ width: "auto" }} />
        </Link>

        <div className="hact">
          <button type="button" className="xbtn" onClick={() => setSearchOpen(true)} aria-label={t(SEARCH_COPY.open)}>
            <svg width="17" height="17" viewBox="0 0 17 17" fill="none" aria-hidden="true">
              <circle cx="7.2" cy="7.2" r="5.6" stroke="currentColor" strokeWidth="1.3" />
              <path d="M11.4 11.4L15.5 15.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
            </svg>
          </button>
          <LocaleSwitcher className="hide-m" label={t(HEADER_COPY.language)} />
          <Link className="cap lnk hide-m" href={viewer ? "/account" : "/login"}>
            {t(viewer ? AUTH_COPY.account : AUTH_COPY.signIn)}
          </Link>
          <button type="button" className="cap lnk" style={{ whiteSpace: "nowrap" }} onClick={() => setCartOpen(true)}>
            {t(HEADER_COPY.bag)} ({mounted ? bagCount : 0})
          </button>
        </div>
      </div>
    </header>
  );
}
