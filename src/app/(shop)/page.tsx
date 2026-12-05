import { AboutSection } from "@/components/storefront/home/AboutSection";
import { FaqSection } from "@/components/storefront/home/FaqSection";
import { HeroSection } from "@/components/storefront/home/HeroSection";
import { StoreGrid } from "@/components/storefront/home/StoreGrid";
import { TypeMarquee } from "@/components/storefront/home/TypeMarquee";
import { StyleTiles } from "@/components/storefront/home/StyleTiles";

/**
 * Valour home — section order follows the design canvas:
 * hero → type band → (01) styles → (02) store → (03) about → (04) terms & FAQ.
 * Catalogue data comes from the shop layout's StorefrontProvider.
 */
export default function ShopHomePage() {
  return (
    <>
      <HeroSection />
      <TypeMarquee />
      <StyleTiles />
      <StoreGrid />
      <AboutSection />
      <FaqSection />
    </>
  );
}
