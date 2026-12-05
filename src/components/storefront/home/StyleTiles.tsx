"use client";

import Image from "next/image";
import Link from "next/link";
import { STYLE_TILES_COPY } from "@/config";
import { cn } from "@/lib/utils";
import { useStorefront } from "../StorefrontProvider";

const ArrowIcon = () => (
  <svg className="tarr" width="22" height="14" viewBox="0 0 15 10" fill="none" aria-hidden="true">
    <path d="M1 5h13M10 1l4 4-4 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Tile looks (background + title treatment) cycle through the styles in admin order. */
const LOOKS = [
  { tile: "tile-v0", title: "th3" },
  { tile: "tile-v1", title: "th3 serif" },
  { tile: "tile-v2", title: "th3 heavy" },
] as const;

/** (01) Shop by style: one expanding tile per active style (managed in admin). */
export function StyleTiles() {
  const { t, catalog } = useStorefront();
  if (catalog.styles.length === 0) return null;

  return (
    <section id="styles" className="sec">
      <div className="wrap">
        <div className="two rv">
          <div>
            <div className="mono eyebrow">{t(STYLE_TILES_COPY.eyebrow)}</div>
            <h2 className="serif h2 md">
              {t(STYLE_TILES_COPY.titleA)}
              <br />
              <em>{t(STYLE_TILES_COPY.titleB)}</em>
            </h2>
          </div>
          <p className="body" style={{ alignSelf: "end", justifySelf: "end", maxWidth: 420 }}>
            {t(STYLE_TILES_COPY.body)}
          </p>
        </div>

        <div className="tiles" style={{ marginTop: 64 }}>
          {catalog.styles.map((s, i) => {
            const look = LOOKS[i % LOOKS.length];
            const href = `/products?style=${s.slug}`;
            return (
              <div key={s.slug} className={cn("tile", look.tile)}>
                {s.imageUrl ? (
                  <div className="tg">
                    <Image className="gsh" src={s.imageUrl} alt="" fill sizes="360px" />
                  </div>
                ) : null}
                <div className="tin">
                  <div className="ttop muted">
                    <span className="mono">{String(i + 1).padStart(2, "0")}</span>
                    <span className="mono">
                      {s.productCount} {t(STYLE_TILES_COPY.pieces)}
                    </span>
                  </div>
                  <h3 className={look.title}>
                    <Link className="stretch" href={href}>
                      {s.name}
                    </Link>
                    <ArrowIcon />
                  </h3>
                  <div className="tb">
                    {s.description ? <p className="serif">{s.description}</p> : null}
                    <div className="subs">
                      <Link className="sub cap" href={`${href}&gender=men`}>
                        {t(STYLE_TILES_COPY.men)}
                      </Link>
                      <Link className="sub cap" href={`${href}&gender=women`}>
                        {t(STYLE_TILES_COPY.women)}
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
