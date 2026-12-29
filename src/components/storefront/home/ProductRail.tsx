"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { HOME_COPY } from "@/config";
import type { StorefrontProduct } from "@/types";
import { ProductCard } from "../ProductCard";
import { useStorefront } from "../StorefrontProvider";

const Arrow = ({ flip }: { flip?: boolean }) => (
  <svg width="15" height="10" viewBox="0 0 15 10" fill="none" aria-hidden="true" style={flip ? { transform: "scaleX(-1)" } : undefined}>
    <path d="M1 5h13M10 1l4 4-4 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

interface ProductRailProps {
  id: string;
  title: string;
  products: StorefrontProduct[];
  /** "View all (n)" link to the full listing. */
  viewAll?: { href: string; count: number };
}

/**
 * A titled, horizontally scrolling row of product cards with previous / next
 * arrows (swipe on touch). Arrows switch off at either end.
 */
export function ProductRail({ id, title, products, viewAll }: ProductRailProps) {
  const { t } = useStorefront();
  const railRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const measure = useCallback(() => {
    const el = railRef.current;
    if (!el) return;
    const start = el.scrollLeft <= 2;
    const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2;
    // Same object while nothing changed, so swiping doesn't re-render the cards.
    setEdges((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
  }, []);

  useEffect(() => {
    measure();
    const el = railRef.current;
    if (!el) return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [measure, products.length]);

  const scroll = (direction: -1 | 1) => {
    const el = railRef.current;
    if (el) el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: "smooth" });
  };

  if (products.length === 0) return null;
  const headingId = `${id}-title`;

  return (
    <section id={id} className="sec rail-sec" aria-labelledby={headingId}>
      <div className="wrap">
        <div className="rail-head">
          <h2 id={headingId} className="cap rail-title">
            {title}
          </h2>
          <div className="rail-ctl">
            {viewAll ? (
              <Link className="cap lnk" href={viewAll.href}>
                {t(HOME_COPY.viewAll)} ({viewAll.count})
              </Link>
            ) : null}
            <button type="button" className="rail-btn" aria-label={`${t(HOME_COPY.previous)} — ${title}`} disabled={edges.start} onClick={() => scroll(-1)}>
              <Arrow flip />
            </button>
            <button type="button" className="rail-btn" aria-label={`${t(HOME_COPY.next)} — ${title}`} disabled={edges.end} onClick={() => scroll(1)}>
              <Arrow />
            </button>
          </div>
        </div>
        <div className="rail" ref={railRef} onScroll={measure}>
          {products.map((p) => (
            <div className="rail-item" key={p.id}>
              <ProductCard product={p} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
