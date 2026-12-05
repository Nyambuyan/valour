import { z } from "zod";
import { imageUrlSchema } from "./admin-product.schema";

/** Admin "Styles": main style categories and the product types inside each. */

const slug = z
  .string()
  .trim()
  .min(2, "required")
  .max(60, "too_long")
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "invalid_slug");

export const adminStyleSchema = z.object({
  name: z.string().trim().min(1, "required").max(40, "too_long"),
  slug,
  description: z
    .string()
    .trim()
    .max(400, "too_long")
    .transform((v) => v || null)
    .nullable(),
  imageUrl: imageUrlSchema.nullable(),
  isActive: z.boolean(),
});

export const adminSubcategorySchema = z.object({
  name: z.string().trim().min(1, "required").max(40, "too_long"),
  slug,
  isActive: z.boolean(),
});

export type AdminStyleInput = z.infer<typeof adminStyleSchema>;
export type AdminSubcategoryInput = z.infer<typeof adminSubcategorySchema>;

/** "Old Money" → "old-money" (used to suggest the URL part). */
export function toSlug(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}
