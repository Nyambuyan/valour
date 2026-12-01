import type { ReactNode } from "react";
import { QuickView } from "@/components/storefront/QuickView";
import { StorefrontProvider, type StorefrontViewer } from "@/components/storefront/StorefrontProvider";
import type { Locale, StorefrontCatalog } from "@/types";
import { AnnouncementBar } from "./AnnouncementBar";
import { BagDrawer } from "./BagDrawer";
import { OverlayScrim } from "./OverlayScrim";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { SiteMenu } from "./SiteMenu";

export interface StorefrontShellProps {
  locale: Locale;
  catalog: StorefrontCatalog;
  viewer: StorefrontViewer | null;
  children: ReactNode;
}

/**
 * Valour storefront chrome: announcement marquee, sticky header, full-screen menu,
 * footer, and the quick-view / bag drawers shared by every storefront page.
 */
export function StorefrontShell({ locale, catalog, viewer, children }: StorefrontShellProps) {
  return (
    <StorefrontProvider locale={locale} catalog={catalog} viewer={viewer}>
      <div className="vl" id="top">
        <AnnouncementBar locale={locale} />
        <SiteHeader />
        <main>{children}</main>
        <SiteFooter />
        <SiteMenu />
        <OverlayScrim />
        <QuickView />
        <BagDrawer />
      </div>
    </StorefrontProvider>
  );
}
