import "server-only";
import { Prisma } from "@prisma/client";
import { getPrismaClient, runInTransaction } from "@/db";
import type { AdminProductInput } from "@/schemas/admin-product.schema";
import { ConflictError, NotFoundError } from "./base.service";

export const ADMIN_PAGE_SIZE = 20;

// ---------------------------------------------------------------------------
// List
// ---------------------------------------------------------------------------

export interface AdminProductRow {
  id: string;
  slug: string;
  styleCode: string;
  nameEn: string;
  nameMn: string;
  imageUrl: string | null;
  style: string | null;
  subcategory: string | null;
  priceMnt: number;
  status: "DRAFT" | "ACTIVE" | "ARCHIVED";
  availability: "READY_STOCK" | "PRE_ORDER";
  totalStock: number;
  lowStockVariants: number;
  soldOutVariants: number;
  variantCount: number;
  updatedAt: string;
}

export async function listAdminProducts(opts: {
  q: string;
  status: "ALL" | "DRAFT" | "ACTIVE" | "ARCHIVED";
  page: number;
}): Promise<{ rows: AdminProductRow[]; total: number; pageCount: number }> {
  const prisma = getPrismaClient();
  const q = opts.q.trim();
  const where: Prisma.ProductWhereInput = {
    ...(opts.status !== "ALL" ? { status: opts.status } : {}),
    ...(q
      ? {
          OR: [
            { nameEn: { contains: q, mode: "insensitive" } },
            { nameMn: { contains: q, mode: "insensitive" } },
            { styleCode: { contains: q, mode: "insensitive" } },
            { variants: { some: { sku: { contains: q, mode: "insensitive" } } } },
          ],
        }
      : {}),
  };

  const [total, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (Math.max(1, opts.page) - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
      include: {
        styleCategory: { select: { name: true } },
        subcategory: { select: { name: true } },
        images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true } },
        variants: { where: { isActive: true }, select: { stock: true, lowStockThreshold: true } },
      },
    }),
  ]);

  return {
    total,
    pageCount: Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)),
    rows: products.map((p) => ({
      id: p.id,
      slug: p.slug,
      styleCode: p.styleCode,
      nameEn: p.nameEn,
      nameMn: p.nameMn,
      imageUrl: p.images[0]?.url ?? null,
      style: p.styleCategory?.name ?? null,
      subcategory: p.subcategory?.name ?? null,
      priceMnt: p.priceMnt,
      status: p.status,
      availability: p.availability,
      totalStock: p.variants.reduce((sum, v) => sum + v.stock, 0),
      lowStockVariants: p.variants.filter((v) => v.stock > 0 && v.stock <= v.lowStockThreshold).length,
      soldOutVariants: p.variants.filter((v) => v.stock === 0).length,
      variantCount: p.variants.length,
      updatedAt: p.updatedAt.toISOString(),
    })),
  };
}

// ---------------------------------------------------------------------------
// Form data
// ---------------------------------------------------------------------------

export interface AdminProductOptions {
  /** Every style (hidden ones marked), each with its own subcategories. */
  styles: { id: string; label: string; subcategories: { id: string; label: string }[] }[];
  drops: { id: string; label: string }[];
  tags: { id: string; label: string }[];
}

export async function getAdminProductOptions(): Promise<AdminProductOptions> {
  const prisma = getPrismaClient();
  const [styles, drops, tags] = await Promise.all([
    prisma.styleCategory.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: { subcategories: { orderBy: [{ sortOrder: "asc" }, { name: "asc" }] } },
    }),
    prisma.drop.findMany({ orderBy: { number: "desc" } }),
    prisma.tag.findMany({ orderBy: { nameEn: "asc" } }),
  ]);
  return {
    styles: styles.map((s) => ({
      id: s.id,
      label: s.isActive ? s.name : `${s.name} (hidden)`,
      subcategories: s.subcategories.map((c) => ({ id: c.id, label: c.isActive ? c.name : `${c.name} (hidden)` })),
    })),
    drops: drops.map((d) => ({ id: d.id, label: `Drop ${String(d.number).padStart(3, "0")} — ${d.nameEn} (${d.status.toLowerCase()})` })),
    tags: tags.map((t) => ({ id: t.id, label: t.nameEn })),
  };
}

const SPEC_KEYS = ["labelEn", "labelMn", "valueEn", "valueMn"] as const;

/** Loads a product into the editor's input shape. */
export async function getAdminProductInput(id: string): Promise<AdminProductInput | null> {
  const p = await getPrismaClient().product.findUnique({
    where: { id },
    include: {
      tags: { select: { id: true } },
      colors: { orderBy: { sortOrder: "asc" }, include: { images: { orderBy: { sortOrder: "asc" } } } },
      variants: { where: { isActive: true }, orderBy: { sortOrder: "asc" }, include: { color: { select: { key: true } } } },
    },
  });
  if (!p) return null;

  const specs = Array.isArray(p.specs)
    ? p.specs.flatMap((row) => {
        if (!row || typeof row !== "object" || Array.isArray(row)) return [];
        const r = row as Record<string, unknown>;
        return SPEC_KEYS.every((k) => typeof r[k] === "string")
          ? [{ labelEn: r.labelEn as string, labelMn: r.labelMn as string, valueEn: r.valueEn as string, valueMn: r.valueMn as string }]
          : [];
      })
    : [];

  return {
    id: p.id,
    nameEn: p.nameEn,
    nameMn: p.nameMn,
    descriptionEn: p.descriptionEn,
    descriptionMn: p.descriptionMn,
    slug: p.slug,
    styleCode: p.styleCode,
    priceMnt: p.priceMnt,
    compareAtPriceMnt: p.compareAtPriceMnt,
    status: p.status,
    availability: p.availability,
    gender: p.gender,
    isNew: p.isNew,
    isFeatured: p.isFeatured,
    styleCategoryId: p.styleCategoryId,
    subcategoryId: p.subcategoryId,
    dropId: p.dropId,
    tagIds: p.tags.map((t) => t.id),
    specs,
    sizes: [...new Set(p.variants.map((v) => v.size))],
    colors: p.colors.map((c) => ({
      id: c.id,
      key: c.key,
      nameEn: c.nameEn,
      nameMn: c.nameMn,
      hex: c.hex,
      images: c.images.map((i) => i.url),
    })),
    variants: p.variants.map((v) => ({ colorKey: v.color.key, size: v.size, stock: v.stock, priceMnt: v.priceMnt })),
  };
}

// ---------------------------------------------------------------------------
// Save
// ---------------------------------------------------------------------------

function skuFor(styleCode: string, colorKey: string, size: string): string {
  const sizePart = size.toUpperCase() === "ONE SIZE" ? "OS" : size.toUpperCase().replace(/[^A-Z0-9]+/g, "");
  return `${styleCode}-${colorKey.toUpperCase()}-${sizePart}`;
}

/**
 * Creates or updates a product with its colours, images and size × colour stock
 * grid in one transaction. Stock changes are written to the inventory ledger.
 * Variants that already appear on orders are deactivated, never deleted.
 */
export async function saveAdminProduct(
  input: AdminProductInput,
  actorId: string,
): Promise<{ id: string; slug: string; previousSlug: string | null }> {
  try {
    return await runInTransaction(async (tx) => {
      const existing = input.id
        ? await tx.product.findUnique({ where: { id: input.id }, select: { id: true, slug: true, publishedAt: true } })
        : null;
      if (input.id && !existing) throw new NotFoundError("Product not found");

      if (input.styleCategoryId) {
        const style = await tx.styleCategory.findUnique({ where: { id: input.styleCategoryId }, select: { id: true } });
        if (!style) throw new ConflictError("style_missing");
      }
      if (input.subcategoryId) {
        const sub = await tx.productSubcategory.findUnique({ where: { id: input.subcategoryId }, select: { styleCategoryId: true } });
        if (!sub || sub.styleCategoryId !== input.styleCategoryId) throw new ConflictError("subcategory_mismatch");
      }

      const data = {
        nameEn: input.nameEn,
        nameMn: input.nameMn,
        descriptionEn: input.descriptionEn,
        descriptionMn: input.descriptionMn,
        slug: input.slug,
        styleCode: input.styleCode,
        priceMnt: input.priceMnt,
        compareAtPriceMnt: input.compareAtPriceMnt,
        status: input.status,
        availability: input.availability,
        // Deposits are gone (orders are paid in full); keep the old column empty.
        preorderDepositPct: null,
        gender: input.gender,
        isNew: input.isNew,
        isFeatured: input.isFeatured,
        specs: input.specs,
        styleCategoryId: input.styleCategoryId,
        subcategoryId: input.subcategoryId,
        dropId: input.dropId,
        // First activation stamps the publish date (drives "newest" sorting).
        publishedAt: existing?.publishedAt ?? (input.status === "ACTIVE" ? new Date() : null),
      } satisfies Prisma.ProductUncheckedUpdateInput;

      const product = existing
        ? await tx.product.update({
            where: { id: existing.id },
            data: { ...data, tags: { set: input.tagIds.map((id) => ({ id })) } },
          })
        : await tx.product.create({
            data: { ...data, tags: { connect: input.tagIds.map((id) => ({ id })) } },
          });

      // ---- Colours (matched by key) ----
      const oldColors = await tx.productColor.findMany({
        where: { productId: product.id },
        include: { variants: { include: { _count: { select: { orderItems: true } } } } },
      });
      const keep = new Set(input.colors.map((c) => c.key));
      for (const old of oldColors.filter((c) => !keep.has(c.key))) {
        if (old.variants.some((v) => v._count.orderItems > 0)) {
          throw new ConflictError(`color_has_orders:${old.key}`);
        }
        await tx.productVariant.deleteMany({ where: { colorId: old.id } });
        await tx.productColor.delete({ where: { id: old.id } });
      }

      // Images are recreated from the editor's list (they have no external references).
      await tx.productImage.deleteMany({ where: { productId: product.id } });

      const colorIds = new Map<string, string>();
      for (const [ci, c] of input.colors.entries()) {
        const color = await tx.productColor.upsert({
          where: { productId_key: { productId: product.id, key: c.key } },
          create: { productId: product.id, key: c.key, nameEn: c.nameEn, nameMn: c.nameMn, hex: c.hex, sortOrder: ci },
          update: { nameEn: c.nameEn, nameMn: c.nameMn, hex: c.hex, sortOrder: ci },
        });
        colorIds.set(c.key, color.id);
        await tx.productImage.createMany({
          data: c.images.map((url, ii) => ({
            productId: product.id,
            colorId: color.id,
            url,
            altEn: `${input.nameEn} in ${c.nameEn}`,
            altMn: `${input.nameMn} — ${c.nameMn}`,
            sortOrder: ci * 10 + ii,
          })),
        });
      }

      // ---- Variants: one per colour × size ----
      const oldVariants = await tx.productVariant.findMany({
        where: { productId: product.id },
        include: { _count: { select: { orderItems: true } } },
      });
      const oldByKey = new Map(oldVariants.map((v) => [`${v.colorId}|${v.size}`, v]));
      const wanted = new Set<string>();
      const stockFor = new Map(input.variants.map((v) => [`${v.colorKey}|${v.size}`, v]));

      // Free every SKU first so renamed style codes / sizes can't collide mid-update.
      for (const v of oldVariants) {
        await tx.productVariant.update({ where: { id: v.id }, data: { sku: `tmp-${v.id}` } });
      }

      for (const c of input.colors) {
        const colorId = colorIds.get(c.key)!;
        for (const [si, size] of input.sizes.entries()) {
          const key = `${colorId}|${size}`;
          wanted.add(key);
          const row = stockFor.get(`${c.key}|${size}`);
          const stock = row?.stock ?? 0;
          const priceMnt = row?.priceMnt ?? null;
          const sku = skuFor(input.styleCode, c.key, size);
          const old = oldByKey.get(key);

          if (old) {
            await tx.productVariant.update({
              where: { id: old.id },
              data: { sku, stock, priceMnt, isActive: true, sortOrder: si },
            });
            if (old.stock !== stock) {
              await tx.inventoryLog.create({
                data: { variantId: old.id, change: stock - old.stock, stockAfter: stock, reason: "ADJUSTMENT", note: "Admin edit", actorId },
              });
            }
          } else {
            const created = await tx.productVariant.create({
              data: { productId: product.id, colorId, size, sku, stock, priceMnt, sortOrder: si },
            });
            if (stock > 0) {
              await tx.inventoryLog.create({
                data: { variantId: created.id, change: stock, stockAfter: stock, reason: "INITIAL", note: "Admin create", actorId },
              });
            }
          }
        }
      }

      for (const v of oldVariants.filter((v) => !wanted.has(`${v.colorId}|${v.size}`))) {
        if (v._count.orderItems > 0) {
          await tx.productVariant.update({ where: { id: v.id }, data: { isActive: false, sku: `retired-${v.id}` } });
        } else {
          await tx.productVariant.delete({ where: { id: v.id } });
        }
      }

      return { id: product.id, slug: product.slug, previousSlug: existing && existing.slug !== product.slug ? existing.slug : null };
    }, { timeoutMs: 20_000 }); // up to 12 colours × 12 sizes of writes
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const target = String((error.meta?.target as string[] | string | undefined) ?? "");
      if (target.includes("slug")) throw new ConflictError("slug_taken");
      if (target.includes("styleCode")) throw new ConflictError("style_code_taken");
      if (target.includes("sku")) throw new ConflictError("sku_taken");
    }
    throw error;
  }
}

/**
 * Deletes a product that has never been ordered; otherwise archives it so order
 * history keeps its links.
 */
export async function deleteOrArchiveProduct(id: string): Promise<{ result: "deleted" | "archived"; slug: string }> {
  const prisma = getPrismaClient();
  const product = await prisma.product.findUnique({
    where: { id },
    select: { slug: true, variants: { select: { _count: { select: { orderItems: true } } } } },
  });
  if (!product) throw new NotFoundError("Product not found");

  if (product.variants.some((v) => v._count.orderItems > 0)) {
    await prisma.product.update({ where: { id }, data: { status: "ARCHIVED" } });
    return { result: "archived", slug: product.slug };
  }
  await runInTransaction(async (tx) => {
    await tx.inventoryLog.deleteMany({ where: { variant: { productId: id } } });
    await tx.product.delete({ where: { id } });
  });
  return { result: "deleted", slug: product.slug };
}

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------

export interface AdminCatalogHealth {
  activeProducts: number;
  draftProducts: number;
  soldOutVariants: number;
  lowStock: { id: string; productId: string; productName: string; colorName: string; size: string; sku: string; stock: number }[];
}

/** Catalogue health numbers for the admin dashboard. */
export async function getAdminCatalogHealth(): Promise<AdminCatalogHealth> {
  const prisma = getPrismaClient();
  const [byStatus, lowStock, soldOutVariants] = await Promise.all([
    prisma.product.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.productVariant.findMany({
      where: { isActive: true, stock: { gt: 0 }, product: { status: "ACTIVE" } },
      orderBy: { stock: "asc" },
      take: 50,
      include: { product: { select: { id: true, nameEn: true } }, color: { select: { nameEn: true } } },
    }),
    prisma.productVariant.count({ where: { isActive: true, stock: 0, product: { status: "ACTIVE" } } }),
  ]);
  const count = (s: string) => byStatus.find((r) => r.status === s)?._count._all ?? 0;
  return {
    activeProducts: count("ACTIVE"),
    draftProducts: count("DRAFT"),
    soldOutVariants,
    // Each variant's own threshold decides what "low" means.
    lowStock: lowStock
      .filter((v) => v.stock <= v.lowStockThreshold)
      .slice(0, 12)
      .map((v) => ({
        id: v.id,
        productId: v.product.id,
        productName: v.product.nameEn,
        colorName: v.color.nameEn,
        size: v.size,
        sku: v.sku,
        stock: v.stock,
      })),
  };
}
