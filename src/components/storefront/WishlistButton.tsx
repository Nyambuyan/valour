"use client";

import { WISHLIST_COPY } from "@/config";
import { cn } from "@/lib/utils";
import { useStorefront } from "./StorefrontProvider";
import { useWishlist } from "./WishlistProvider";

/** Heart toggle used on cards (`cwish`) and the product page (`pwish`). */
export function WishlistButton({
  productId,
  productName,
  className,
}: {
  productId: string;
  productName: string;
  className?: string;
}) {
  const { t } = useStorefront();
  const { isSaved, toggle } = useWishlist();
  const saved = isSaved(productId);

  return (
    <button
      type="button"
      className={cn("wish", saved && "on", className)}
      aria-pressed={saved}
      aria-label={`${t(saved ? WISHLIST_COPY.remove : WISHLIST_COPY.add)}: ${productName}`}
      onClick={() => toggle(productId, productName)}
    >
      <svg width="16" height="15" viewBox="0 0 16 15" aria-hidden="true">
        <path
          d="M8 13.6S1.5 9.7 1.5 5.1A3.3 3.3 0 0 1 8 3.6a3.3 3.3 0 0 1 6.5 1.5C14.5 9.7 8 13.6 8 13.6Z"
          fill={saved ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
