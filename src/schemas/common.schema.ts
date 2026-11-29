import { z } from "zod";
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from "@/constants";

export const localeSchema = z.enum(["mn", "en"]);

export const entityIdSchema = z
  .string()
  .trim()
  .min(1, "Identifier is required")
  .max(64, "Identifier is too long");

export const slugSchema = z
  .string()
  .trim()
  .min(1, "Slug is required")
  .max(120, "Slug is too long")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Slug must contain only lowercase alphanumeric characters and hyphens",
  );

/**
 * Non-negative integer MNT price/amount schema.
 */
export const mntAmountSchema = z
  .number()
  .int("MNT amounts must be whole integers")
  .min(0, "Amount cannot be negative");

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_PAGE_SIZE)
    .default(DEFAULT_PAGE_SIZE),
});

export const sortOrderSchema = z.enum(["asc", "desc"]).default("desc");

export const cartLineInputSchema = z.object({
  productId: entityIdSchema,
  variantId: entityIdSchema,
  quantity: z.number().int().min(1).max(99),
});

export type LocaleInput = z.infer<typeof localeSchema>;
export type PaginationQuery = z.infer<typeof paginationQuerySchema>;
