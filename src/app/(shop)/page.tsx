import { AboutSection } from "@/components/storefront/home/AboutSection";
import { FaqSection } from "@/components/storefront/home/FaqSection";
import { HomeRails } from "@/components/storefront/home/HomeRails";
import { StyleHero } from "@/components/storefront/home/StyleHero";

/**
 * Valour home: full-height style panels → Featured row → one row per style →
 * about the store → terms & FAQ. Styles and products come from the database
 * (shop layout's StorefrontProvider), in the order set in admin.
 */
export default function ShopHomePage() {
  return (
    <>
      {/* The page's main heading, for search engines and screen readers. */}
      <h1 className="sr">Valour — clothing store in Ulaanbaatar</h1>
      <StyleHero />
      <HomeRails />
      <AboutSection />
      <FaqSection />
    </>
  );
}
