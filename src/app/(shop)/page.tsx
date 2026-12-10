import { AboutSection } from "@/components/storefront/home/AboutSection";
import { FaqSection } from "@/components/storefront/home/FaqSection";
import { HomeRails } from "@/components/storefront/home/HomeRails";
import { StyleHero } from "@/components/storefront/home/StyleHero";
import { clientEnv } from "@/config/env.client";
import { STORE_SOCIAL } from "@/constants";

/**
 * Tells Google the site's name ("VALOUR" instead of "valour.mn" in results) and
 * the brand's logo. Built from fixed values only, escaped as Next.js recommends.
 */
function brandJsonLd(): string {
  const url = clientEnv.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  const data = [
    { "@context": "https://schema.org", "@type": "WebSite", name: "VALOUR", alternateName: ["Valour", "valour.mn"], url: `${url}/` },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "VALOUR",
      url: `${url}/`,
      logo: `${url}/images/valour/logo-wordmark.png`,
      sameAs: [STORE_SOCIAL.instagram],
    },
  ];
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/**
 * Valour home: full-height style panels → Featured row → one row per style →
 * about the store → terms & FAQ. Styles and products come from the database
 * (shop layout's StorefrontProvider), in the order set in admin.
 */
export default function ShopHomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: brandJsonLd() }} />
      {/* The page's main heading, for search engines and screen readers. */}
      <h1 className="sr">Valour — clothing store in Ulaanbaatar</h1>
      <StyleHero />
      <HomeRails />
      <AboutSection />
      <FaqSection />
    </>
  );
}
