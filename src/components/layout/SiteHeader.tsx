"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AUTH_COPY, HEADER_COPY, SEARCH_COPY, WISHLIST_COPY } from "@/config";
import { useMounted } from "@/hooks";
import { cn } from "@/lib/utils";
import { useCartStore, useUiStore } from "@/stores";
import { useStorefront } from "@/components/storefront/StorefrontProvider";
import { useStoreActions } from "@/components/storefront/useStoreActions";
import { useWishlist } from "@/components/storefront/WishlistProvider";

/** Always shown this close to the top of the page (px). */
const SHOW_ABOVE = 180;
/** Travel in one direction before the header hides / comes back (px). */
const HIDE_AFTER = 12;
const SHOW_AFTER = 24;

/**
 * Sticky header: burger · centred logo · search, account, wishlist + bag. Turns frosted after 24px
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
  const bagCount = useCartStore((s) =>
    s.items.reduce((sum, item) => sum + item.quantity, 0),
  );
  const { count: savedCount } = useWishlist();

  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    // Phones bounce past both ends of the page and jitter during a fast flick,
    // so positions are clamped to the page and the header only reacts after the
    // finger has clearly travelled one way (measured from the last turn).
    const position = () =>
      Math.min(Math.max(window.scrollY, 0), Math.max(0, document.documentElement.scrollHeight - window.innerHeight));
    let last = position();
    let turn = last;
    let goingDown = false;
    let frame = 0;

    const read = () => {
      frame = 0;
      const y = position();
      if (y !== last) {
        const down = y > last;
        if (down !== goingDown) {
          goingDown = down;
          turn = last;
        }
        last = y;
      }
      setScrolled(y > 24);
      if (y < SHOW_ABOVE) setHidden(false);
      else if (goingDown && y - turn > HIDE_AFTER) setHidden(true);
      else if (!goingDown && turn - y > SHOW_AFTER) setHidden(false);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  // Bars that stick under the header (shop title and filters) follow it.
  const isHidden = hidden && !isMenuOpen;
  useEffect(() => {
    document.documentElement.toggleAttribute("data-header-hidden", isHidden);
    return () => document.documentElement.removeAttribute("data-header-hidden");
  }, [isHidden]);

  return (
    <>
      <header
        className={cn(
          "hdr",
          scrolled && "is-scrolled",
          isHidden && "is-hidden",
          isMenuOpen && "is-menu",
        )}
      >
        <div className="hin">
          <div style={{ display: "flex", alignItems: "center" }}>
            <button
              type="button"
              className={cn("burger", isMenuOpen && "is-open")}
              onClick={toggleMenu}
              aria-label={t(
                isMenuOpen ? HEADER_COPY.closeMenu : HEADER_COPY.openMenu,
              )}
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
            <Image
              src="/images/valour/logo.svg"
              alt="Valour"
              width={190}
              height={19}
              priority
              unoptimized
              style={{ width: "auto" }}
            />
          </Link>

          <div className="hact">
            <button
              type="button"
              className="xbtn"
              onClick={() => setSearchOpen(true)}
              aria-label={t(SEARCH_COPY.open)}
            >
              <svg
                width="17"
                height="17"
                viewBox="0 0 17 17"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  cx="7.2"
                  cy="7.2"
                  r="5.6"
                  stroke="currentColor"
                  strokeWidth="1.3"
                />
                <path
                  d="M11.4 11.4L15.5 15.5"
                  stroke="currentColor"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                />
              </svg>
            </button>
            <Link
              className="cap lnk hide-m"
              href={viewer ? "/account" : "/login"}
            >
              {t(viewer ? AUTH_COPY.account : AUTH_COPY.signIn)}
            </Link>
            {/* Guests land on sign-in and come back to their wishlist. */}
            <Link
              className="xbtn hd-heart"
              href="/wishlist"
              aria-label={`${t(WISHLIST_COPY.title)}${savedCount ? ` (${savedCount})` : ""}`}
            >
              <svg
                width="18"
                height="17"
                viewBox="0 0 18 17"
                fill={savedCount ? "currentColor" : "none"}
                aria-hidden="true"
              >
                <path
                  d="M9 15.5s-6.5-3.9-6.5-8.6A3.6 3.6 0 0 1 9 4.6a3.6 3.6 0 0 1 6.5 2.3C15.5 11.6 9 15.5 9 15.5z"
                  stroke="currentColor"
                  strokeWidth="1.3"
                  strokeLinejoin="round"
                />
              </svg>
              {savedCount ? (
                <span className="hd-count mono">{savedCount}</span>
              ) : null}
            </Link>
          </div>
        </div>
      </header>

      {/* The bag floats at the bottom right on every page (outside the header so it
        stays put when the header slides away on scroll). */}
      <button
        type="button"
        className="fbag"
        onClick={() => setCartOpen(true)}
        aria-label={`${t(HEADER_COPY.bag)} (${mounted ? bagCount : 0})`}
      >
        <svg
          width="15"
          height="16"
          viewBox="0 0 15 16"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M2 5h11l-.8 9.2a1 1 0 0 1-1 .8H3.8a1 1 0 0 1-1-.8L2 5z"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M5 5V3.8a2.5 2.5 0 0 1 5 0V5"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </svg>
        <span className="cap">{t(HEADER_COPY.bag)}</span>
        <span className="fbag-n mono">{mounted ? bagCount : 0}</span>
      </button>
    </>
  );
}
