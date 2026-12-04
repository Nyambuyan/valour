/**
 * Image loader for next/image (see next.config.ts).
 *
 * Product photos live on Cloudinary. Instead of sending the original upload
 * (often several MB from a phone camera), ask Cloudinary for a copy resized to
 * the width the browser needs, in the best format it supports (WebP/AVIF), at
 * an automatic quality. Anything else (the SVG artwork in /public, local
 * development uploads) is served as is.
 */
export default function imageLoader({ src, width, quality }: { src: string; width: number; quality?: number }): string {
  const marker = "/image/upload/";
  if (src.startsWith("https://res.cloudinary.com/") && src.includes(marker)) {
    const [base, rest] = src.split(marker);
    const params = ["f_auto", "c_limit", `w_${width}`, `q_${quality ?? "auto"}`].join(",");
    return `${base}${marker}${params}/${rest}`;
  }
  // Same file for every width; the parameter only keeps next/image's width check happy.
  return src.includes("?") ? src : `${src}?w=${width}`;
}
