"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { SearchSuggestion } from "@/app/api/search/route";
import { SEARCH_COPY } from "@/config";
import { cn, formatMnt } from "@/lib/utils";
import { useUiStore } from "@/stores";
import type { ApiResponse } from "@/types";
import { useStorefront } from "@/components/storefront/StorefrontProvider";

const DEBOUNCE_MS = 180;
const POPULAR_TERMS = ["Hoodie", "Puffer", "Knit", "Denim", "Loafer"];

/**
 * Search panel that drops from the top: oversized serif input, live
 * typo-tolerant suggestions, Enter for the full results page.
 */
export function SearchOverlay() {
  const { t } = useStorefront();
  const router = useRouter();
  const isOpen = useUiStore((s) => s.isSearchOpen);
  const setSearchOpen = useUiStore((s) => s.setSearchOpen);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{ q: string; items: SearchSuggestion[] } | null>(null);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus({ preventScroll: true });
  }, [isOpen]);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: controller.signal })
        .then((r) => r.json() as Promise<ApiResponse<SearchSuggestion[]>>)
        .then((body) => {
          if (body.success) setResults({ q, items: body.data });
        })
        .catch(() => {
          /* aborted or offline — keep the previous suggestions */
        });
    }, DEBOUNCE_MS);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const q = query.trim();
  const suggestions = q.length >= 2 && results?.q === q ? results.items : null;

  const go = (term: string) => {
    const value = term.trim();
    if (value.length < 2) return;
    setSearchOpen(false);
    router.push(`/search?q=${encodeURIComponent(value)}`);
  };

  return (
    <div className={cn("srch", isOpen && "is-open")} inert={!isOpen} role="dialog" aria-label={t(SEARCH_COPY.label)}>
      <div className="wrap">
        <div className="srch-top">
          <span className="mono muted">{t(SEARCH_COPY.eyebrow)}</span>
          <button type="button" className="xbtn" onClick={() => setSearchOpen(false)} aria-label={t(SEARCH_COPY.close)}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path d="M1.5 1.5l11 11M12.5 1.5l-11 11" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            go(query);
          }}
        >
          <label className="sr" htmlFor="site-search">
            {t(SEARCH_COPY.label)}
          </label>
          <input
            ref={inputRef}
            id="site-search"
            className="nlin"
            type="search"
            autoComplete="off"
            placeholder={t(SEARCH_COPY.placeholder)}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </form>

        <div className="srch-body">
          {q.length < 2 ? (
            <div className="srch-pop">
              <span className="mono muted">{t(SEARCH_COPY.popular)}</span>
              {POPULAR_TERMS.map((term) => (
                <button key={term} type="button" className="sub cap" onClick={() => go(term)}>
                  {term}
                </button>
              ))}
            </div>
          ) : suggestions && suggestions.length === 0 ? (
            <p className="mono muted" style={{ margin: 0 }}>
              {t(SEARCH_COPY.none)} “{q}”
            </p>
          ) : suggestions ? (
            <>
              <ul className="srch-list">
                {suggestions.map((s) => (
                  <li key={s.slug}>
                    <Link href={`/products/${s.slug}`} onClick={() => setSearchOpen(false)}>
                      <span className="bth" style={{ flexBasis: 56, height: 68 }}>
                        <Image src={s.imageUrl} alt="" fill sizes="56px" unoptimized />
                      </span>
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <span className="cn" style={{ display: "block" }}>
                          {t(s.name)}
                        </span>
                        {s.wardrobe ? <span className="mono muted">{t(s.wardrobe)}</span> : null}
                      </span>
                      <span className="price">{formatMnt(s.priceMnt)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <button type="button" className="cap lnk" onClick={() => go(query)}>
                {t(SEARCH_COPY.viewAll)} →
              </button>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
