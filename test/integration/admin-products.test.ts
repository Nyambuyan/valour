import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getPrismaClient } from "@/db";
import type { AdminProductInput } from "@/schemas/admin-product.schema";
import {
  deleteOrArchiveProduct,
  getAdminProductInput,
  listAdminProducts,
  saveAdminProduct,
} from "@/services/admin-product.service";
import { ConflictError } from "@/services/base.service";
import { setWishlisted, getWishlistProductIds } from "@/services/wishlist.service";

const prisma = getPrismaClient();
let adminId = "";
let styleId = "";
let subcategoryId = "";
let otherSubcategoryId = "";
const created: string[] = [];

function draft(overrides: Partial<AdminProductInput> = {}): AdminProductInput {
  return {
    nameEn: "Integration Scarf",
    nameMn: "Туршилтын ороолт",
    descriptionEn: "Test product",
    descriptionMn: "Туршилтын бараа",
    slug: `it-scarf-${Date.now()}`,
    styleCode: `VLR-IT${Date.now().toString().slice(-6)}`,
    priceMnt: 120000,
    compareAtPriceMnt: null,
    status: "ACTIVE",
    availability: "READY_STOCK",
    gender: "UNISEX",
    isNew: true,
    isFeatured: false,
    styleCategoryId: styleId,
    subcategoryId,
    dropId: null,
    tagIds: [],
    specs: [{ labelEn: "Material", labelMn: "Материал", valueEn: "Wool", valueMn: "Ноос" }],
    sizes: ["S", "M"],
    colors: [
      { key: "rust", nameEn: "Rust", nameMn: "Зэв", hex: "#A85230", images: ["/images/valour/products/ribbed-beanie-black.svg"] },
      { key: "navy", nameEn: "Navy", nameMn: "Хар хөх", hex: "#26324A", images: ["/images/valour/products/ribbed-beanie-grey.svg"] },
    ],
    variants: [
      { colorKey: "rust", size: "S", stock: 5, priceMnt: null },
      { colorKey: "rust", size: "M", stock: 0, priceMnt: null },
      { colorKey: "navy", size: "S", stock: 2, priceMnt: 130000 },
      { colorKey: "navy", size: "M", stock: 7, priceMnt: null },
    ],
    ...overrides,
  };
}

beforeAll(async () => {
  adminId = (await prisma.user.findUniqueOrThrow({ where: { email: "admin@valour.mn" } })).id;
  const street = await prisma.styleCategory.findUniqueOrThrow({ where: { slug: "street" }, include: { subcategories: true } });
  styleId = street.id;
  subcategoryId = street.subcategories.find((s) => s.slug === "headwear")!.id;
  otherSubcategoryId = (await prisma.productSubcategory.findFirstOrThrow({ where: { styleCategory: { slug: "gorpcore" } } })).id;
});

afterAll(async () => {
  for (const id of created) {
    await prisma.orderItem.deleteMany({ where: { variant: { productId: id } } });
    await prisma.order.deleteMany({ where: { number: { startsWith: "IT-" } } });
    await prisma.inventoryLog.deleteMany({ where: { variant: { productId: id } } });
    await prisma.product.deleteMany({ where: { id } });
  }
});

describe("saveAdminProduct — create", () => {
  it("creates colours, images, a full colour × size variant grid and inventory logs", async () => {
    const input = draft();
    const { id } = await saveAdminProduct(input, adminId);
    created.push(id);

    const p = await prisma.product.findUniqueOrThrow({
      where: { id },
      include: { variants: { orderBy: { sku: "asc" } }, images: true, colors: true },
    });
    expect(p.publishedAt).not.toBeNull();
    expect(p.colors).toHaveLength(2);
    expect(p.images).toHaveLength(2);
    expect(p.variants.map((v) => v.sku)).toEqual([
      `${input.styleCode}-NAVY-M`,
      `${input.styleCode}-NAVY-S`,
      `${input.styleCode}-RUST-M`,
      `${input.styleCode}-RUST-S`,
    ]);
    expect(p.variants.find((v) => v.sku.endsWith("NAVY-S"))?.priceMnt).toBe(130000);

    const logs = await prisma.inventoryLog.findMany({ where: { variant: { productId: id } } });
    // Zero-stock variants get no "initial" entry.
    expect(logs.map((l) => [l.reason, l.change, l.actorId])).toEqual(
      expect.arrayContaining([
        ["INITIAL", 5, adminId],
        ["INITIAL", 2, adminId],
        ["INITIAL", 7, adminId],
      ]),
    );
    expect(logs).toHaveLength(3);
  });

  it("round-trips through the editor input unchanged", async () => {
    const input = draft();
    const { id } = await saveAdminProduct(input, adminId);
    created.push(id);
    const loaded = await getAdminProductInput(id);
    const { variants, ...rest } = input;
    expect(loaded).toMatchObject({ ...rest, id, colors: input.colors.map((c) => expect.objectContaining(c)) });
    // Variant order follows size sort order, so compare as a set.
    expect(loaded?.variants).toEqual(expect.arrayContaining(variants));
    expect(loaded?.variants).toHaveLength(variants.length);
  });

  it("rejects duplicate slugs and style codes", async () => {
    const input = draft();
    const { id } = await saveAdminProduct(input, adminId);
    created.push(id);
    await expect(saveAdminProduct({ ...draft(), slug: input.slug }, adminId)).rejects.toThrow(new ConflictError("slug_taken"));
    await expect(saveAdminProduct({ ...draft(), styleCode: input.styleCode }, adminId)).rejects.toThrow(
      new ConflictError("style_code_taken"),
    );
  });
});

describe("saveAdminProduct — style and type", () => {
  it("files the product under its style and type", async () => {
    const { id } = await saveAdminProduct(draft(), adminId);
    created.push(id);
    const p = await prisma.product.findUniqueOrThrow({ where: { id } });
    expect([p.styleCategoryId, p.subcategoryId]).toEqual([styleId, subcategoryId]);
  });

  it("rejects a type from another style", async () => {
    await expect(saveAdminProduct(draft({ subcategoryId: otherSubcategoryId }), adminId)).rejects.toThrow(
      new ConflictError("subcategory_mismatch"),
    );
  });

  it("allows a product with no style yet", async () => {
    const { id } = await saveAdminProduct(draft({ styleCategoryId: null, subcategoryId: null }), adminId);
    created.push(id);
    expect((await prisma.product.findUniqueOrThrow({ where: { id } })).styleCategoryId).toBeNull();
  });
});

describe("saveAdminProduct — update", () => {
  it("logs stock adjustments, drops removed sizes and regenerates SKUs on style-code change", async () => {
    const input = draft();
    const { id } = await saveAdminProduct(input, adminId);
    created.push(id);

    const newCode = `${input.styleCode}X`;
    await saveAdminProduct(
      {
        ...input,
        id,
        styleCode: newCode,
        sizes: ["S"],
        variants: [
          { colorKey: "rust", size: "S", stock: 2, priceMnt: null },
          { colorKey: "navy", size: "S", stock: 2, priceMnt: null },
        ],
      },
      adminId,
    );

    const variants = await prisma.productVariant.findMany({ where: { productId: id }, orderBy: { sku: "asc" } });
    expect(variants.map((v) => [v.sku, v.stock])).toEqual([
      [`${newCode}-NAVY-S`, 2],
      [`${newCode}-RUST-S`, 2],
    ]);
    const adjust = await prisma.inventoryLog.findMany({ where: { variant: { productId: id }, reason: "ADJUSTMENT" } });
    expect(adjust.map((l) => l.change)).toEqual([-3]);
  });

  it("refreshes the slug and reports the old one for cache invalidation", async () => {
    const input = draft();
    const { id } = await saveAdminProduct(input, adminId);
    created.push(id);
    const result = await saveAdminProduct({ ...input, id, slug: `${input.slug}-v2` }, adminId);
    expect(result.previousSlug).toBe(input.slug);
  });
});

describe("order history protection", () => {
  it("deactivates (not deletes) ordered variants, blocks removing their colour, archives instead of deleting", async () => {
    const input = draft();
    const { id } = await saveAdminProduct(input, adminId);
    created.push(id);
    const ordered = await prisma.productVariant.findFirstOrThrow({ where: { productId: id, size: "M", color: { key: "navy" } } });
    await prisma.order.create({
      data: {
        number: `IT-${Date.now()}`,
        email: "buyer@example.com",
        phone: "99110000",
        subtotalMnt: 120000,
        totalMnt: 120000,
        deliveryMethod: "UB_STANDARD",
        shippingAddress: {},
        items: {
          create: {
            variantId: ordered.id,
            productId: id,
            productName: input.nameEn,
            styleCode: input.styleCode,
            sku: ordered.sku,
            colorName: "Navy",
            size: "M",
            unitPriceMnt: 120000,
            quantity: 1,
            lineTotalMnt: 120000,
          },
        },
      },
    });

    // Removing size M keeps the ordered variant (inactive) and deletes the other M.
    await saveAdminProduct({ ...input, id, sizes: ["S"], variants: input.variants.filter((v) => v.size === "S") }, adminId);
    const after = await prisma.productVariant.findMany({ where: { productId: id, size: "M" } });
    expect(after).toHaveLength(1);
    expect(after[0]).toMatchObject({ id: ordered.id, isActive: false });

    // Removing the navy colour entirely is refused.
    await expect(
      saveAdminProduct(
        { ...input, id, colors: [input.colors[0]], variants: input.variants.filter((v) => v.colorKey === "rust") },
        adminId,
      ),
    ).rejects.toThrow(/color_has_orders:navy/);

    // Delete falls back to archive.
    expect((await deleteOrArchiveProduct(id)).result).toBe("archived");
    expect((await prisma.product.findUniqueOrThrow({ where: { id } })).status).toBe("ARCHIVED");
  });

  it("hard-deletes products that were never ordered", async () => {
    const { id } = await saveAdminProduct(draft(), adminId);
    expect((await deleteOrArchiveProduct(id)).result).toBe("deleted");
    expect(await prisma.product.findUnique({ where: { id } })).toBeNull();
  });
});

describe("admin list", () => {
  it("finds products by SKU and reports stock warnings", async () => {
    const input = draft();
    const { id } = await saveAdminProduct(input, adminId);
    created.push(id);
    const { rows } = await listAdminProducts({ q: `${input.styleCode}-RUST-M`, status: "ALL", page: 1 });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id, totalStock: 14, soldOutVariants: 1, lowStockVariants: 1, variantCount: 4 });
  });
});

describe("wishlist", () => {
  it("adds, dedupes and removes", async () => {
    const userId = (await prisma.user.findUniqueOrThrow({ where: { email: "sara@example.com" } })).id;
    const productId = (await prisma.product.findUniqueOrThrow({ where: { slug: "ribbed-beanie" } })).id;
    await setWishlisted(userId, productId, true);
    await setWishlisted(userId, productId, true);
    expect(await getWishlistProductIds(userId)).toEqual([productId]);
    await setWishlisted(userId, productId, false);
    expect(await getWishlistProductIds(userId)).toEqual([]);
  });
});
