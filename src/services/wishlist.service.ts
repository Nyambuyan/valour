import "server-only";
import { getPrismaClient } from "@/db";
import { NotFoundError } from "./base.service";

export async function getWishlistProductIds(userId: string): Promise<string[]> {
  const rows = await getPrismaClient().wishlistItem.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: { productId: true },
  });
  return rows.map((r) => r.productId);
}

/** Adds or removes a product; returns whether it is saved afterwards. */
export async function setWishlisted(userId: string, productId: string, saved: boolean): Promise<boolean> {
  const prisma = getPrismaClient();
  if (!saved) {
    await prisma.wishlistItem.deleteMany({ where: { userId, productId } });
    return false;
  }
  const product = await prisma.product.findFirst({
    where: { id: productId, status: "ACTIVE" },
    select: { id: true },
  });
  if (!product) throw new NotFoundError("Product not found");
  await prisma.wishlistItem.upsert({
    where: { userId_productId: { userId, productId } },
    create: { userId, productId },
    update: {},
  });
  return true;
}
