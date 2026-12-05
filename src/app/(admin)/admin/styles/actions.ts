"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { adminStyleSchema, adminSubcategorySchema } from "@/schemas/admin-style.schema";
import {
  createStyle,
  createSubcategory,
  deleteStyle,
  deleteSubcategory,
  moveStyle,
  moveSubcategory,
  updateStyle,
  updateSubcategory,
} from "@/services/admin-style.service";
import { AppError, UnauthorizedError } from "@/services/base.service";
import { CATALOG_CACHE_TAG } from "@/services/catalog.service";

export type AdminStyleResult = { ok: true } | { ok: false; error: string; fieldErrors?: Record<string, string> };

const idSchema = z.cuid();
const directionSchema = z.union([z.literal(-1), z.literal(1)]);

/**
 * Every change is admin-only and refreshes the storefront (navigation, listing,
 * menu, footer and product pages all show style names).
 */
async function run(fn: () => Promise<unknown>): Promise<AdminStyleResult> {
  try {
    await requireAdmin();
  } catch (error) {
    return { ok: false, error: error instanceof UnauthorizedError ? "signed_out" : "forbidden" };
  }
  try {
    await fn();
    updateTag(CATALOG_CACHE_TAG);
    return { ok: true };
  } catch (error) {
    if (error instanceof AppError) {
      return { ok: false, error: error.message, fieldErrors: error.message === "slug_taken" ? { slug: "slug_taken" } : undefined };
    }
    console.error("[admin-styles] action failed", error);
    return { ok: false, error: "server_error" };
  }
}

function invalid(error: z.ZodError): AdminStyleResult {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) fieldErrors[issue.path.join(".")] ??= issue.message;
  return { ok: false, error: "invalid", fieldErrors };
}

export async function saveStyleAction(id: string | null, raw: unknown): Promise<AdminStyleResult> {
  const parsed = adminStyleSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error);
  if (id !== null && !idSchema.safeParse(id).success) return { ok: false, error: "not_found" };
  return run(() => (id ? updateStyle(id, parsed.data) : createStyle(parsed.data)));
}

export async function deleteStyleAction(id: string): Promise<AdminStyleResult> {
  if (!idSchema.safeParse(id).success) return { ok: false, error: "not_found" };
  return run(() => deleteStyle(id));
}

export async function moveStyleAction(id: string, direction: number): Promise<AdminStyleResult> {
  const dir = directionSchema.safeParse(direction);
  if (!idSchema.safeParse(id).success || !dir.success) return { ok: false, error: "not_found" };
  return run(() => moveStyle(id, dir.data));
}

export async function saveSubcategoryAction(styleId: string, id: string | null, raw: unknown): Promise<AdminStyleResult> {
  const parsed = adminSubcategorySchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error);
  if (!idSchema.safeParse(styleId).success || (id !== null && !idSchema.safeParse(id).success)) {
    return { ok: false, error: "not_found" };
  }
  return run(() => (id ? updateSubcategory(id, parsed.data) : createSubcategory(styleId, parsed.data)));
}

export async function deleteSubcategoryAction(id: string): Promise<AdminStyleResult> {
  if (!idSchema.safeParse(id).success) return { ok: false, error: "not_found" };
  return run(() => deleteSubcategory(id));
}

export async function moveSubcategoryAction(id: string, direction: number): Promise<AdminStyleResult> {
  const dir = directionSchema.safeParse(direction);
  if (!idSchema.safeParse(id).success || !dir.success) return { ok: false, error: "not_found" };
  return run(() => moveSubcategory(id, dir.data));
}
