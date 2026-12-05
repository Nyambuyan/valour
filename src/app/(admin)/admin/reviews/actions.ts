"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { deleteReview, setReviewStatus } from "@/services/admin-review.service";
import { AppError, UnauthorizedError } from "@/services/base.service";
import { CATALOG_CACHE_TAG } from "@/services/catalog.service";

export type AdminReviewResult = { ok: true } | { ok: false; error: string };

const idSchema = z.cuid();
const statusSchema = z.enum(["APPROVED", "REJECTED"]);

/** Ratings show on product pages and listings, so both caches are refreshed. */
function refreshStorefront(slug: string) {
  updateTag(CATALOG_CACHE_TAG);
  updateTag(`product:${slug}`);
}

async function run(id: unknown, fn: (id: string) => Promise<{ slug: string }>): Promise<AdminReviewResult> {
  try {
    await requireAdmin();
  } catch (error) {
    // No sign-in (e.g. 10 idle minutes) vs signed in without admin rights.
    return { ok: false, error: error instanceof UnauthorizedError ? "signed_out" : "forbidden" };
  }
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return { ok: false, error: "not_found" };
  try {
    const { slug } = await fn(parsed.data);
    refreshStorefront(slug);
    return { ok: true };
  } catch (error) {
    if (error instanceof AppError) return { ok: false, error: error.message };
    console.error("[admin-reviews] action failed", error);
    return { ok: false, error: "server_error" };
  }
}

export async function setReviewStatusAction(id: string, status: unknown) {
  const parsed = statusSchema.safeParse(status);
  if (!parsed.success) return { ok: false, error: "invalid_status" } as const;
  return run(id, (rid) => setReviewStatus(rid, parsed.data));
}

export async function deleteReviewAction(id: string) {
  return run(id, (rid) => deleteReview(rid));
}
