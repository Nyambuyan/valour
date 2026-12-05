"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { adminProductSchema } from "@/schemas/admin-product.schema";
import { AppError, UnauthorizedError } from "@/services/base.service";
import { deleteOrArchiveProduct, saveAdminProduct } from "@/services/admin-product.service";
import { CATALOG_CACHE_TAG } from "@/services/catalog.service";

export type SaveProductResult =
  | { ok: true; id: string; slug: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

/** Storefront caches to drop after any product change, so shoppers see it at once. */
function refreshStorefront(...slugs: (string | null)[]) {
  updateTag(CATALOG_CACHE_TAG);
  for (const slug of slugs) if (slug) updateTag(`product:${slug}`);
}

/** Create or update a product (admin only; input re-validated server-side). */
export async function saveProductAction(raw: unknown): Promise<SaveProductResult> {
  let session;
  try {
    session = await requireAdmin();
  } catch (error) {
    // No sign-in (e.g. 10 idle minutes) vs signed in without admin rights.
    return { ok: false, error: error instanceof UnauthorizedError ? "signed_out" : "forbidden" };
  }

  const parsed = adminProductSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join(".") || "form";
      fieldErrors[key] ??= issue.message;
    }
    return { ok: false, error: "validation", fieldErrors };
  }

  try {
    const saved = await saveAdminProduct(parsed.data, session.user.id);
    refreshStorefront(saved.slug, saved.previousSlug);
    return { ok: true, id: saved.id, slug: saved.slug };
  } catch (error) {
    if (error instanceof AppError) {
      const [code] = error.message.split(":");
      const field = (
        { slug_taken: "slug", style_code_taken: "styleCode", style_missing: "styleCategoryId", subcategory_mismatch: "subcategoryId" } as Record<string, string>
      )[code];
      return { ok: false, error: error.message, fieldErrors: field ? { [field]: code } : undefined };
    }
    console.error("[admin] save product failed", error);
    return { ok: false, error: "server_error" };
  }
}

export async function deleteProductAction(id: string): Promise<{ ok: true; result: "deleted" | "archived" } | { ok: false; error: string }> {
  try {
    await requireAdmin();
  } catch (error) {
    // No sign-in (e.g. 10 idle minutes) vs signed in without admin rights.
    return { ok: false, error: error instanceof UnauthorizedError ? "signed_out" : "forbidden" };
  }
  if (!z.cuid().safeParse(id).success) return { ok: false, error: "invalid" };

  try {
    const { result, slug } = await deleteOrArchiveProduct(id);
    refreshStorefront(slug);
    return { ok: true, result };
  } catch (error) {
    if (error instanceof AppError) return { ok: false, error: error.message };
    console.error("[admin] delete product failed", error);
    return { ok: false, error: "server_error" };
  }
}
