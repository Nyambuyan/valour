import type { ReactNode } from "react";
import { StorefrontProvider, type StorefrontViewer } from "@/components/storefront/StorefrontProvider";
import { CartSync } from "@/components/storefront/CartSync";
import { StorefrontSessionActivity } from "@/components/storefront/StorefrontSessionActivity";
import { WishlistProvider } from "@/components/storefront/WishlistProvider";
import type { Locale, StorefrontCatalog } from "@/types";
import { AnnouncementBar } from "./AnnouncementBar";
import { BagDrawer } from "./BagDrawer";
import { OverlayScrim } from "./OverlayScrim";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { SearchOverlay } from "./SearchOverlay";
import { SiteMenu } from "./SiteMenu";

export interface StorefrontShellProps {
  locale: Locale;
  catalog: StorefrontCatalog;
  viewer: StorefrontViewer | null;
  wishlistIds: string[];
  children: ReactNode;
}

/**
 * Valour storefront chrome: announcement marquee, sticky header, full-screen menu,
 * footer, search overlay and bag drawer shared by every storefront page.
 */
export function StorefrontShell({ locale, catalog, viewer, wishlistIds, children }: StorefrontShellProps) {
  return (
    <StorefrontProvider locale={locale} catalog={catalog} viewer={viewer}>
      <WishlistProvider initialIds={wishlistIds}>
        <div className="vl" id="top">
          <AnnouncementBar locale={locale} />
          <SiteHeader />
          <main>{children}</main>
          <SiteFooter />
          <SiteMenu />
          <SearchOverlay />
          <OverlayScrim />
          <BagDrawer />
          <CartSync />
          <StorefrontSessionActivity />
        </div>
      </WishlistProvider>
    </StorefrontProvider>
  );
}
