import type { NextConfig } from "next";

/**
 * Security headers for every response (pages, API, files). The proxy adds
 * X-Frame-Options / nosniff / Referrer-Policy on page requests as well.
 */
const SECURITY_HEADERS = [
  // Browsers only ever talk to the store over HTTPS (2 years).
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  // No other site may frame the store; no plugins; <base> can't be hijacked.
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // The store never needs the camera, microphone, location or payment-request APIs.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  // Product photos are resized and compressed by Cloudinary (src/lib/images/loader.ts).
  images: {
    loader: "custom",
    loaderFile: "./src/lib/images/loader.ts",
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
