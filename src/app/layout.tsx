import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { clientEnv } from "@/config";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: clientEnv.NEXT_PUBLIC_APP_NAME,
    template: `%s | ${clientEnv.NEXT_PUBLIC_APP_NAME}`,
  },
  description:
    "Minimalist streetwear and contemporary fashion store. Prices in Mongolian Tugrik (MNT).",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang={clientEnv.NEXT_PUBLIC_DEFAULT_LOCALE}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-white text-neutral-950 antialiased dark:bg-neutral-950 dark:text-neutral-50">
        {children}
      </body>
    </html>
  );
}
