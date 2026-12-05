import { z } from "zod";

/**
 * Admin product editor payload. Validated on the server for every save; the
 * client form uses the same schema for instant feedback.
 */

const text = (max: number) => z.string().trim().min(1, "required").max(max, "too_long");
const id = z.cuid("required");

/** Seed images, local uploads (/uploads/<uuid>.<ext>) or Cloudinary HTTPS URLs only. */
export const imageUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (url) =>
      /^\/images\/valour\/[a-z0-9/_-]+\.(svg|png|jpe?g|webp)$/.test(url) ||
      /^\/uploads\/[0-9a-f-]{36}\.(jpg|png|webp|avif)$/.test(url) ||
      /^https:\/\/res\.cloudinary\.com\/[A-Za-z0-9_-]+\/image\/upload\/[A-Za-z0-9_\-./]+$/.test(url),
    "invalid_image",
  );

const sizeLabel = z.string().trim().min(1, "required").max(12, "too_long").regex(/^[A-Za-z0-9 ./-]+$/, "invalid_size");
const mnt = z.number().int("whole_number").min(0, "min_zero").max(100_000_000, "too_large");

export const adminColorSchema = z.object({
  id: id.optional(),
  key: z.string().trim().min(1, "required").max(32).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "invalid_key"),
  nameEn: text(40),
  nameMn: text(40),
  hex: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "invalid_hex"),
  images: z.array(imageUrlSchema).min(1, "image_required").max(8, "too_many_images"),
});

export const adminVariantSchema = z.object({
  colorKey: z.string(),
  size: sizeLabel,
  stock: z.number().int("whole_number").min(0, "min_zero").max(100_000, "too_large"),
  priceMnt: mnt.nullable(),
});

export const adminProductSchema = z
  .object({
    id: id.optional(),
    nameEn: text(120),
    nameMn: text(120),
    descriptionEn: text(4000),
    descriptionMn: text(4000),
    slug: z.string().trim().min(2, "required").max(80, "too_long").regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "invalid_slug"),
    styleCode: z.string().trim().min(3, "required").max(32, "too_long").regex(/^[A-Z0-9-]+$/, "invalid_style_code"),
    priceMnt: mnt,
    compareAtPriceMnt: mnt.nullable(),
    status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]),
    availability: z.enum(["READY_STOCK", "PRE_ORDER"]),
    gender: z.enum(["MEN", "WOMEN", "UNISEX"]),
    isNew: z.boolean(),
    isFeatured: z.boolean(),
    /** Main style (admin "Styles"); optional so a draft can be saved before styles exist. */
    styleCategoryId: id.nullable(),
    /** Product type within that style; must belong to it (checked on save). */
    subcategoryId: id.nullable(),
    dropId: id.nullable(),
    tagIds: z.array(id).max(20),
    specs: z
      .array(z.object({ labelEn: text(40), labelMn: text(40), valueEn: text(200), valueMn: text(200) }))
      .max(12),
    sizes: z.array(sizeLabel).min(1, "size_required").max(12),
    colors: z.array(adminColorSchema).min(1, "color_required").max(12),
    variants: z.array(adminVariantSchema).max(144),
  })
  .superRefine((p, ctx) => {
    const dup = <T>(list: T[]) => list.find((v, i) => list.indexOf(v) !== i);
    if (dup(p.sizes.map((s) => s.toUpperCase()))) ctx.addIssue({ code: "custom", path: ["sizes"], message: "duplicate_size" });
    if (dup(p.colors.map((c) => c.key))) ctx.addIssue({ code: "custom", path: ["colors"], message: "duplicate_color" });
    if (p.compareAtPriceMnt !== null && p.compareAtPriceMnt <= p.priceMnt) {
      ctx.addIssue({ code: "custom", path: ["compareAtPriceMnt"], message: "compare_at_not_higher" });
    }
    if (p.subcategoryId && !p.styleCategoryId) {
      ctx.addIssue({ code: "custom", path: ["subcategoryId"], message: "style_required" });
    }
    const keys = new Set(p.colors.map((c) => c.key));
    const sizes = new Set(p.sizes);
    for (const v of p.variants) {
      if (!keys.has(v.colorKey) || !sizes.has(v.size)) {
        ctx.addIssue({ code: "custom", path: ["variants"], message: "variant_mismatch" });
        break;
      }
    }
  });

export type AdminProductInput = z.infer<typeof adminProductSchema>;
export type AdminColorInput = z.infer<typeof adminColorSchema>;
