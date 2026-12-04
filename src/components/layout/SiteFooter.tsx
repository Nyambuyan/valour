"use client";

import Image from "next/image";
import Link from "next/link";
import { FOOTER_COPY } from "@/config";
import { STORE_SOCIAL } from "@/constants";
import { useStorefront } from "@/components/storefront/StorefrontProvider";
import { useStoreActions } from "@/components/storefront/useStoreActions";

/** Shop, Help and Contact columns, the full-width wordmark, and the coordinates strip. */
export function SiteFooter() {
  const { t, catalog } = useStorefront();
  const { goToSection } = useStoreActions();

  return (
    <footer className="ft">
      <div className="wrap">
        <div className="fcols">
          <div>
            <div className="mono fhead">{t(FOOTER_COPY.shop)}</div>
            {catalog.wardrobes.map((w) => (
              <Link key={w.slug} className="lnk" href={`/category/${w.slug}`}>
                {t(w.name)}
              </Link>
            ))}
            <Link className="lnk" href="/category/accessories">
              {t(FOOTER_COPY.accessories)}
            </Link>
          </div>
          <div>
            <div className="mono fhead">{t(FOOTER_COPY.help)}</div>
            {/* Both answered in the home page's Shipping & FAQ section. */}
            <button type="button" className="lnk" onClick={() => goToSection("faq")}>
              {t(FOOTER_COPY.delivery)}
            </button>
            <button type="button" className="lnk" onClick={() => goToSection("faq")}>
              {t(FOOTER_COPY.preorderTerms)}
            </button>
          </div>
          <div>
            <div className="mono fhead">{t(FOOTER_COPY.contact)}</div>
            {STORE_SOCIAL.facebook ? (
              <a className="lnk" href={STORE_SOCIAL.facebook} target="_blank" rel="noreferrer">
                Facebook
              </a>
            ) : null}
            {STORE_SOCIAL.instagram ? (
              <a className="lnk" href={STORE_SOCIAL.instagram} target="_blank" rel="noreferrer">
                Instagram
              </a>
            ) : null}
            {STORE_SOCIAL.email ? (
              <a className="lnk" href={`mailto:${STORE_SOCIAL.email}`}>
                {STORE_SOCIAL.email}
              </a>
            ) : null}
          </div>
        </div>
        <Image className="flogo" src="/images/valour/logo.svg" alt="Valour" width={4604} height={472} unoptimized />
        <div className="fbot mono">
          <span>© 2026 Valour®</span>
          <span>Ulaanbaatar — 47.92° N, 106.92° E</span>
          <button type="button" className="lnk" onClick={() => goToSection("top")}>
            {t(FOOTER_COPY.backToTop)}
          </button>
        </div>
      </div>
    </footer>
  );
}
