"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { toggleWishlistAction } from "@/app/(shop)/wishlist/actions";
import { WISHLIST_COPY } from "@/config";
import { toast } from "@/stores";
import { useStorefront } from "./StorefrontProvider";

interface WishlistContextValue {
  isSaved: (productId: string) => boolean;
  toggle: (productId: string, productName: string) => void;
  count: number;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

/**
 * Wishlist state for signed-in customers, seeded from the server and updated
 * optimistically. Guests are sent to sign in and brought back afterwards.
 */
export function WishlistProvider({ initialIds, children }: { initialIds: string[]; children: ReactNode }) {
  const { t, viewer } = useStorefront();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [ids, setIds] = useState(() => new Set(initialIds));

  const toggle = useCallback(
    (productId: string, productName: string) => {
      if (!viewer) {
        const qs = searchParams.toString();
        router.push(`/login?callbackUrl=${encodeURIComponent(qs ? `${pathname}?${qs}` : pathname)}`);
        return;
      }
      const next = !ids.has(productId);
      const apply = (saved: boolean) =>
        setIds((prev) => {
          const copy = new Set(prev);
          if (saved) copy.add(productId);
          else copy.delete(productId);
          return copy;
        });

      apply(next);
      void toggleWishlistAction({ productId, saved: next }).then((result) => {
        if (!result.ok) {
          apply(!next);
          toast.error(t(WISHLIST_COPY.failed));
          return;
        }
        toast.info(`${productName} — ${t(next ? WISHLIST_COPY.saved : WISHLIST_COPY.removed)}`, {
          action: next ? { label: t(WISHLIST_COPY.view), onClick: () => router.push("/wishlist") } : undefined,
        });
      });
    },
    [ids, viewer, router, pathname, searchParams, t],
  );

  const value = useMemo<WishlistContextValue>(
    () => ({ isSaved: (id) => ids.has(id), toggle, count: ids.size }),
    [ids, toggle],
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist(): WishlistContextValue {
  const value = useContext(WishlistContext);
  if (!value) throw new Error("useWishlist must be used inside <WishlistProvider>");
  return value;
}
