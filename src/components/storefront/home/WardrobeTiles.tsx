"use client";

import Image from "next/image";
import Link from "next/link";
import { WARDROBE_COPY } from "@/config";
import { cn } from "@/lib/utils";
import type { WardrobeSlug } from "@/types";
import { useStorefront } from "../StorefrontProvider";

const ArrowIcon = () => (
  <svg className="tarr" width="22" height="14" viewBox="0 0 15 10" fill="none" aria-hidden="true">
    <path d="M1 5h13M10 1l4 4-4 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Each wardrobe gets its own title treatment, as in the design. */
const TITLE_CLASS: Record<WardrobeSlug, string> = {
  gorpcore: "th3",
  "old-money": "th3 serif",
  street: "th3 heavy",
};

/** (02) The wardrobes: three expanding tiles that filter the store grid. */
export function WardrobeTiles() {
  const { t, catalog } = useStorefront();

  return (
    <section id="wardrobes" className="sec">
      <div className="wrap">
        <div className="two rv">
          <div>
            <div className="mono eyebrow">{t(WARDROBE_COPY.eyebrow)}</div>
            <h2 className="serif h2 md">
              {t(WARDROBE_COPY.titleA)}
              <br />
              <em>{t(WARDROBE_COPY.titleB)}</em>
            </h2>
          </div>
          <p className="body" style={{ alignSelf: "end", justifySelf: "end", maxWidth: 420 }}>
            {t(WARDROBE_COPY.body)}
          </p>
        </div>

        <div className="tiles" style={{ marginTop: 64 }}>
          {catalog.wardrobes.map((w, i) => (
            <div key={w.slug} className={cn("tile", `tile-${w.slug}`)}>
              {w.heroImage ? (
                <div className="tg">
                  <Image className="gsh" src={w.heroImage} alt="" fill unoptimized sizes="360px" />
                </div>
              ) : null}
              <div className="tin">
                <div className="ttop muted">
                  <span className="mono">
                    {String(i + 1).padStart(2, "0")} — {t(w.kicker)}
                  </span>
                  <span className="mono">
                    {w.productCount} {t(WARDROBE_COPY.pieces)}
                  </span>
                </div>
                <h3 className={TITLE_CLASS[w.slug]}>
                  <Link className="stretch" href={`/category/${w.slug}`}>
                    {t(w.name)}
                  </Link>
                  <ArrowIcon />
                </h3>
                <div className="tb">
                  <p className="serif">{t(w.tagline)}</p>
                  <div className="subs">
                    <Link className="sub cap" href={`/category/${w.slug}?dept=men`}>
                      {t(WARDROBE_COPY.men)}
                    </Link>
                    <Link className="sub cap" href={`/category/${w.slug}?dept=women`}>
                      {t(WARDROBE_COPY.women)}
                    </Link>
                    <Link className="sub cap" href={`/category/${w.slug}?dept=accessories`}>
                      {t(WARDROBE_COPY.accessories)}
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
