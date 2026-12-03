import { z } from "zod";
import { MAX_CART_LINES, MAX_LINE_QUANTITY } from "@/lib/pricing/cart-math";

/**
 * Checkout payload, validated on the server for every order. Error messages
 * are codes mapped to copy in CHECKOUT_COPY.errors.
 */

const text = (max: number) => z.string().trim().min(1, "required").max(max, "too_long");

/** Mongolian mobile numbers: 8 digits, optional +976 / 976 prefix. Stored as 8 digits. */
export const phoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s()-]/g, "").replace(/^\+?976/, ""))
  .pipe(z.string().regex(/^[0-9]{8}$/, "invalid_phone"));

export const addressSchema = z.object({
  area: z.enum(["ulaanbaatar", "countryside"]),
  /** "Улаанбаатар" or an aimag name. */
  city: text(60),
  /** UB district or sum (soum). */
  district: text(60),
  khoroo: z.string().trim().max(40).optional().default(""),
  line1: text(200),
  line2: z.string().trim().max(200).optional().default(""),
  notes: z.string().trim().max(300).optional().default(""),
});

export const checkoutSchema = z
  .object({
    lines: z
      .array(z.object({ productId: z.cuid(), variantId: z.cuid(), quantity: z.number().int().min(1).max(MAX_LINE_QUANTITY) }))
      .min(1, "empty_cart")
      .max(MAX_CART_LINES),
    couponCode: z.string().trim().max(32).regex(/^[A-Za-z0-9 _-]*$/).nullable(),
    name: text(80),
    email: z.string().trim().toLowerCase().pipe(z.email("invalid_email").max(254)),
    phone: phoneSchema,
    deliveryMethod: z.enum(["UB_STANDARD", "UB_EXPRESS", "COUNTRYSIDE", "STORE_PICKUP"]),
    address: addressSchema.nullable(),
    saveAddress: z.boolean().default(false),
    locale: z.enum(["mn", "en"]),
  })
  .superRefine((v, ctx) => {
    if (v.deliveryMethod === "STORE_PICKUP") return;
    if (!v.address) {
      ctx.addIssue({ code: "custom", path: ["address"], message: "address_required" });
      return;
    }
    const needsUb = v.deliveryMethod === "UB_STANDARD" || v.deliveryMethod === "UB_EXPRESS";
    if (needsUb && v.address.area !== "ulaanbaatar") {
      ctx.addIssue({ code: "custom", path: ["deliveryMethod"], message: "method_area_mismatch" });
    }
    if (v.deliveryMethod === "COUNTRYSIDE" && v.address.area !== "countryside") {
      ctx.addIssue({ code: "custom", path: ["deliveryMethod"], message: "method_area_mismatch" });
    }
  });

export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type AddressInput = z.infer<typeof addressSchema>;
