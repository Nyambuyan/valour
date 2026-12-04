import { AboutSection } from "@/components/storefront/home/AboutSection";
import { DropListSignup } from "@/components/storefront/home/DropListSignup";
import { DropSection } from "@/components/storefront/home/DropSection";
import { FaqSection } from "@/components/storefront/home/FaqSection";
import { HeroSection } from "@/components/storefront/home/HeroSection";
import { StoreGrid } from "@/components/storefront/home/StoreGrid";
import { TypeMarquee } from "@/components/storefront/home/TypeMarquee";
import { WardrobeTiles } from "@/components/storefront/home/WardrobeTiles";

/**
 * Valour home — section order follows the design canvas:
 * hero → (01) drop → type band → (02) wardrobes → (03) store → (04) about →
 * (05) terms & FAQ → (06) drop list.
 * Catalogue data comes from the shop layout's StorefrontProvider.
 */
export default function ShopHomePage() {
  return (
    <>
      <HeroSection />
      <DropSection />
      <TypeMarquee />
      <WardrobeTiles />
      <StoreGrid />
      <AboutSection />
      <FaqSection />
      <DropListSignup />
    </>
  );
}
