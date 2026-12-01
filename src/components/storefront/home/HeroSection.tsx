"use client";

import Image from "next/image";
import { HERO_COPY } from "@/config";
import { useStorefront } from "../StorefrontProvider";
import { useStoreActions } from "../useStoreActions";

const ArrowIcon = () => (
  <svg width="15" height="10" viewBox="0 0 15 10" fill="none" aria-hidden="true">
    <path d="M1 5h13M10 1l4 4-4 4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Hero: outlined drop number behind a floating hero garment, with coordinates in the corners. */
export function HeroSection() {
  const { t, catalog } = useStorefront();
  const { goToSection, goToShop } = useStoreActions();
  const drop = catalog.liveDrop;
  const dropNo = drop ? String(drop.number).padStart(3, "0") : "";
  const heroProduct = catalog.products.find((p) => p.inLiveDrop && p.isNew) ?? catalog.products[0];
  const heroColor = heroProduct?.colors[0];

  return (
    <section className="hero" aria-label={`${t(HERO_COPY.ariaLabel)} ${dropNo}`}>
      <div className="numw">
        <div className="num" aria-hidden="true">
          {dropNo}
        </div>
      </div>
      <div className="mono hide-m in hmeta" style={{ left: 36, animationDelay: ".5s" }}>
        VLR / Drop {dropNo}
        <br />
        {drop ? `${drop.season} — ${t(drop.name)}` : null}
        <br />
        47.9184° N, 106.9177° E
      </div>
      <div className="mono hide-m in hmeta" style={{ right: 36, textAlign: "right", animationDelay: ".6s" }}>
        {t(HERO_COPY.locationLine1)}
        <br />
        {t(HERO_COPY.locationLine2)}
        <br />
        {t(HERO_COPY.styles)}
      </div>
      <div className="mono vt hide-m" style={{ left: 30 }}>
        FW —— 2026
      </div>
      <div className="mono vt hide-m" style={{ right: 30 }}>
        Drop {dropNo} {drop ? t(drop.name) : ""} — Valour® — Ulaanbaatar
      </div>
      {heroColor ? (
        <div className="hst">
          <div>
            <Image className="gsh" src={heroColor.imageUrl} alt={t(heroColor.imageAlt)} fill priority unoptimized sizes="560px" />
          </div>
        </div>
      ) : null}
      <div className="hbot">
        <div className="mono in muted" style={{ animationDelay: ".35s" }}>
          {t(HERO_COPY.kicker)} — {dropNo}
        </div>
        <h1 className="mask h1">
          <span style={{ animationDelay: ".15s" }}>{drop ? t(drop.name) : "Valour"}</span>
        </h1>
        <p
          className="serif in"
          style={{ margin: "14px 0 0", fontSize: "clamp(19px, 1.7vw, 24px)", fontStyle: "italic", color: "#3f3f3c", animationDelay: ".45s" }}
        >
          {t(HERO_COPY.tagline)}
        </p>
        <div className="in hctas" style={{ animationDelay: ".6s" }}>
          <button type="button" className="btn" onClick={() => goToSection("drop")}>
            <span>{t(HERO_COPY.shopDrop)}</span>
            <ArrowIcon />
          </button>
          <button type="button" className="btn ghost" onClick={() => goToShop("all", "all")}>
            <span>{t(HERO_COPY.explore)}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
