import "server-only";
import { Prisma } from "@prisma/client";
import { getPrismaClient, runInTransaction } from "@/db";
import type { AdminStyleInput, AdminSubcategoryInput } from "@/schemas/admin-style.schema";
import { ConflictError, NotFoundError } from "./base.service";

/**
 * Admin management of the shop navigation: style categories (Old Money, …) and
 * each style's own product types (Jacket, Trouser, …). Deleting a style or type
 * never deletes products — they just lose that label (and can be re-filed).
 */

export interface AdminStyle {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  isActive: boolean;
  productCount: number;
  subcategories: { id: string; slug: string; name: string; isActive: boolean; productCount: number }[];
}

export async function listAdminStyles(): Promise<AdminStyle[]> {
  const styles = await getPrismaClient().styleCategory.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: {
      _count: { select: { products: true } },
      subcategories: {
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        include: { _count: { select: { products: true } } },
      },
    },
  });
  return styles.map((s) => ({
    id: s.id,
    slug: s.slug,
    name: s.name,
    description: s.description,
    imageUrl: s.imageUrl,
    isActive: s.isActive,
    productCount: s._count.products,
    subcategories: s.subcategories.map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      isActive: c.isActive,
      productCount: c._count.products,
    })),
  }));
}

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

export async function createStyle(input: AdminStyleInput): Promise<{ id: string }> {
  const prisma = getPrismaClient();
  try {
    const last = await prisma.styleCategory.aggregate({ _max: { sortOrder: true } });
    const style = await prisma.styleCategory.create({
      data: { ...input, sortOrder: (last._max.sortOrder ?? -1) + 1 },
      select: { id: true },
    });
    return style;
  } catch (error) {
    if (isUniqueViolation(error)) throw new ConflictError("slug_taken");
    throw error;
  }
}

export async function updateStyle(id: string, input: AdminStyleInput): Promise<void> {
  try {
    await getPrismaClient().styleCategory.update({ where: { id }, data: input });
  } catch (error) {
    if (isUniqueViolation(error)) throw new ConflictError("slug_taken");
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") throw new NotFoundError("not_found");
    throw error;
  }
}

/** Deletes a style and its types; its products stay, without a style. */
export async function deleteStyle(id: string): Promise<void> {
  const prisma = getPrismaClient();
  const found = await prisma.styleCategory.findUnique({ where: { id }, select: { id: true } });
  if (!found) throw new NotFoundError("not_found");
  await prisma.styleCategory.delete({ where: { id } });
}

/** Swaps sort order with the neighbour above (-1) or below (+1), then renumbers 0…n. */
async function move<T extends { id: string }>(
  rows: T[],
  id: string,
  direction: -1 | 1,
  save: (id: string, sortOrder: number) => Promise<unknown>,
): Promise<void> {
  const index = rows.findIndex((r) => r.id === id);
  if (index === -1) throw new NotFoundError("not_found");
  const target = index + direction;
  if (target < 0 || target >= rows.length) return;
  const next = [...rows];
  [next[index], next[target]] = [next[target], next[index]];
  for (const [i, row] of next.entries()) await save(row.id, i);
}

export async function moveStyle(id: string, direction: -1 | 1): Promise<void> {
  await runInTransaction(async (tx) => {
    const rows = await tx.styleCategory.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { id: true } });
    await move(rows, id, direction, (rowId, sortOrder) => tx.styleCategory.update({ where: { id: rowId }, data: { sortOrder } }));
  });
}

// ---------------------------------------------------------------------------
// Subcategories (product types within one style)
// ---------------------------------------------------------------------------

export async function createSubcategory(styleId: string, input: AdminSubcategoryInput): Promise<{ id: string }> {
  const prisma = getPrismaClient();
  const style = await prisma.styleCategory.findUnique({ where: { id: styleId }, select: { id: true } });
  if (!style) throw new NotFoundError("not_found");
  try {
    const last = await prisma.productSubcategory.aggregate({ where: { styleCategoryId: styleId }, _max: { sortOrder: true } });
    return await prisma.productSubcategory.create({
      data: { ...input, styleCategoryId: styleId, sortOrder: (last._max.sortOrder ?? -1) + 1 },
      select: { id: true },
    });
  } catch (error) {
    if (isUniqueViolation(error)) throw new ConflictError("slug_taken");
    throw error;
  }
}

export async function updateSubcategory(id: string, input: AdminSubcategoryInput): Promise<void> {
  try {
    await getPrismaClient().productSubcategory.update({ where: { id }, data: input });
  } catch (error) {
    if (isUniqueViolation(error)) throw new ConflictError("slug_taken");
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") throw new NotFoundError("not_found");
    throw error;
  }
}

/** Deletes a product type; its products stay in the style, without a type. */
export async function deleteSubcategory(id: string): Promise<void> {
  const prisma = getPrismaClient();
  const found = await prisma.productSubcategory.findUnique({ where: { id }, select: { id: true } });
  if (!found) throw new NotFoundError("not_found");
  await prisma.productSubcategory.delete({ where: { id } });
}

export async function moveSubcategory(id: string, direction: -1 | 1): Promise<void> {
  await runInTransaction(async (tx) => {
    const sub = await tx.productSubcategory.findUnique({ where: { id }, select: { styleCategoryId: true } });
    if (!sub) throw new NotFoundError("not_found");
    const rows = await tx.productSubcategory.findMany({
      where: { styleCategoryId: sub.styleCategoryId },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: { id: true },
    });
    await move(rows, id, direction, (rowId, sortOrder) => tx.productSubcategory.update({ where: { id: rowId }, data: { sortOrder } }));
  });
}
