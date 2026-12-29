import type { Metadata } from "next";
import { Archivo, DM_Mono, Geist, Instrument_Serif } from "next/font/google";
import { ToastViewport } from "@/components/ui";
import { clientEnv } from "@/config";
import "./globals.css";
import "./valour.css";

/**
 * Valour type system (from the "Valour — Store Website" design canvas):
 * - Archivo (variable width + weight) for UI and display caps
 * - DM Mono for metadata labels
 * - Instrument Serif for editorial headlines
 * Geist is kept as a Cyrillic fallback because none of the three ship Cyrillic glyphs,
 * so Mongolian copy still renders in a clean grotesque.
 */
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
  display: "swap",
});

const dmMono = DM_Mono({
  variable: "--font-dm-mono",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500"],
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin", "latin-ext"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
});

const geistCyrillic = Geist({
  variable: "--font-cyrillic",
  subsets: ["cyrillic", "cyrillic-ext"],
  display: "swap",
});

export const metadata: Metadata = {
  // Resolves relative Open Graph / canonical URLs against the public site URL.
  metadataBase: new URL(clientEnv.NEXT_PUBLIC_APP_URL),
  title: {
    default: `${clientEnv.NEXT_PUBLIC_APP_NAME} — Courage, worn well`,
    template: `%s | ${clientEnv.NEXT_PUBLIC_APP_NAME}`,
  },
  description:
    "Valour is an Ulaanbaatar store for people who dress with intent — styles for men and women, in small drops. Prices in MNT, pay with QPay & SocialPay.",
  // Site name Google and link previews show (instead of the bare domain).
  applicationName: "VALOUR",
  openGraph: { siteName: "VALOUR", type: "website", locale: "en_US" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      // New pages open at the top at once instead of smooth-scrolling there.
      data-scroll-behavior="smooth"
      className={`${archivo.variable} ${dmMono.variable} ${instrumentSerif.variable} ${geistCyrillic.variable} h-full`}
    >
      <body className="min-h-full antialiased">
        {children}
        <ToastViewport />
      </body>
    </html>
  );
}
