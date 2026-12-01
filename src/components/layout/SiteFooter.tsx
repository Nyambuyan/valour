"use client";

import Image from "next/image";
import Link from "next/link";
import { FOOTER_COPY, LISTING_COPY, WISHLIST_COPY } from "@/config";
import { STORE_SOCIAL } from "@/constants";
import { useStorefront } from "@/components/storefront/StorefrontProvider";
import { useStoreActions } from "@/components/storefront/useStoreActions";

/** Four link columns, the full-width wordmark, and the coordinates strip. */
export function SiteFooter() {
  const { t, catalog } = useStorefront();
  const { goToSection } = useStoreActions();

  return (
    <footer className="ft">
      <div className="wrap">
        <div className="fcols">
          <div>
            <div className="mono fhead">{t(FOOTER_COPY.shop)}</div>
            <button type="button" className="lnk" onClick={() => goToSection("drop")}>
              {t(FOOTER_COPY.newDrop)}
            </button>
            {catalog.wardrobes.map((w) => (
              <Link key={w.slug} className="lnk" href={`/category/${w.slug}`}>
                {t(w.name)}
              </Link>
            ))}
            <Link className="lnk" href="/category/accessories">
              {t(FOOTER_COPY.accessories)}
            </Link>
            <Link className="lnk" href="/products">
              {t(LISTING_COPY.allTitle)}
            </Link>
          </div>
          <div>
            <div className="mono fhead">{t(FOOTER_COPY.help)}</div>
            {/* Help pages are built in the polish section. */}
            <p>{t(FOOTER_COPY.sizeGuide)}</p>
            <p>{t(FOOTER_COPY.delivery)}</p>
            <p>{t(FOOTER_COPY.preorderTerms)}</p>
            <button type="button" className="lnk" onClick={() => goToSection("about")}>
              {t(FOOTER_COPY.contact)}
            </button>
          </div>
          <div>
            <div className="mono fhead">{t(FOOTER_COPY.follow)}</div>
            <a className="lnk" href={STORE_SOCIAL.instagram} target="_blank" rel="noreferrer">
              Instagram
            </a>
            <Link className="lnk" href="/wishlist">
              {t(WISHLIST_COPY.title)}
            </Link>
            <button type="button" className="lnk" onClick={() => goToSection("list")}>
              {t(FOOTER_COPY.dropList)}
            </button>
          </div>
          <div>
            <div className="mono fhead">{t(FOOTER_COPY.store)}</div>
            <p>{t(FOOTER_COPY.city)}</p>
            <p>{t(FOOTER_COPY.shipping)}</p>
            <p>{t(FOOTER_COPY.payments)}</p>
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
