"use server";

import { z } from "zod";
import { getServerSession } from "@/lib/auth";
import { setWishlisted } from "@/services/wishlist.service";

const inputSchema = z.object({ productId: z.cuid(), saved: z.boolean() });

export type WishlistResult = { ok: true; saved: boolean } | { ok: false; error: "unauthenticated" | "invalid" | "server_error" };

/** Saves or un-saves a product for the signed-in customer. */
export async function toggleWishlistAction(input: { productId: string; saved: boolean }): Promise<WishlistResult> {
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };

  const session = await getServerSession();
  if (!session) return { ok: false, error: "unauthenticated" };

  try {
    const saved = await setWishlisted(session.user.id, parsed.data.productId, parsed.data.saved);
    return { ok: true, saved };
  } catch (error) {
    console.error("[wishlist] toggle failed", error);
    return { ok: false, error: "server_error" };
  }
}
