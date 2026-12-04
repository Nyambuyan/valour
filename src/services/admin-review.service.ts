import "server-only";
import type { Prisma, ReviewStatus } from "@prisma/client";
import { getPrismaClient, runInTransaction } from "@/db";
import { refreshProductRating } from "./account.service";
import { NotFoundError } from "./base.service";

/**
 * Review moderation. New and edited reviews wait as PENDING; only APPROVED
 * ones appear on the product page and count toward its star rating, which is
 * recomputed after every change.
 */

export const REVIEW_FILTERS = ["PENDING", "APPROVED", "REJECTED", "ALL"] as const;
export type ReviewFilter = (typeof REVIEW_FILTERS)[number];
const PAGE_SIZE = 20;

export async function listAdminReviews(opts: { filter: ReviewFilter; page: number }) {
  const prisma = getPrismaClient();
  const where: Prisma.ReviewWhereInput = opts.filter === "ALL" ? {} : { status: opts.filter };
  const [total, rows, counts] = await Promise.all([
    prisma.review.count({ where }),
    prisma.review.findMany({
      where,
      // Waiting reviews oldest first (a queue); the rest newest first.
      orderBy: { createdAt: opts.filter === "PENDING" ? "asc" : "desc" },
      skip: (opts.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        product: { select: { id: true, slug: true, nameEn: true, ratingAvg: true, ratingCount: true } },
        user: { select: { name: true, email: true } },
      },
    }),
    prisma.review.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);
  const countBy = Object.fromEntries(counts.map((c) => [c.status, c._count._all])) as Partial<Record<ReviewStatus, number>>;
  return {
    total,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    pendingCount: countBy.PENDING ?? 0,
    rows: rows.map((r) => ({
      id: r.id,
      status: r.status,
      rating: r.rating,
      title: r.title,
      body: r.body,
      isVerifiedPurchase: r.isVerifiedPurchase,
      createdAt: r.createdAt.toISOString(),
      edited: r.updatedAt.getTime() - r.createdAt.getTime() > 60_000,
      product: { id: r.product.id, slug: r.product.slug, name: r.product.nameEn },
      author: r.user.name ?? r.user.email,
      email: r.user.email,
    })),
  };
}

export async function countPendingReviews(): Promise<number> {
  return getPrismaClient().review.count({ where: { status: "PENDING" } });
}

/** Approve or reject. Returns the product's slug so its page can be refreshed. */
export async function setReviewStatus(id: string, status: "APPROVED" | "REJECTED"): Promise<{ slug: string }> {
  const review = await runInTransaction(async (tx) => {
    const found = await tx.review.findUnique({ where: { id }, include: { product: { select: { slug: true } } } });
    if (!found) throw new NotFoundError("Review not found");
    await tx.review.update({ where: { id }, data: { status } });
    return found;
  });
  await refreshProductRating(review.productId);
  return { slug: review.product.slug };
}

/** Removes a review for good (spam, abuse). The customer can write a new one. */
export async function deleteReview(id: string): Promise<{ slug: string }> {
  const review = await getPrismaClient().review.findUnique({ where: { id }, include: { product: { select: { slug: true } } } });
  if (!review) throw new NotFoundError("Review not found");
  await getPrismaClient().review.delete({ where: { id } });
  await refreshProductRating(review.productId);
  return { slug: review.product.slug };
}
