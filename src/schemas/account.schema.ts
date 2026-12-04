import { z } from "zod";
import { passwordSchema } from "./auth.schema";
import { addressSchema, phoneSchema } from "./checkout.schema";

export const profileSchema = z.object({
  name: z.string().trim().min(2, "name_required").max(80, "too_long"),
  phone: z.union([z.literal(""), phoneSchema]),
  locale: z.enum(["mn", "en"]),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().max(72).default(""),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, { path: ["confirmPassword"], message: "password_mismatch" });

export const savedAddressSchema = addressSchema.extend({
  recipientName: z.string().trim().min(2, "required").max(80, "too_long"),
  phone: phoneSchema,
  isDefault: z.boolean().default(false),
});

export const reviewSchema = z.object({
  productId: z.cuid(),
  rating: z.number().int().min(1, "rating_required").max(5),
  title: z.string().trim().max(80, "too_long").default(""),
  body: z.string().trim().min(10, "review_too_short").max(2000, "too_long"),
});

export type ProfileInput = z.infer<typeof profileSchema>;
export type SavedAddressInput = z.infer<typeof savedAddressSchema>;
export type ReviewInput = z.infer<typeof reviewSchema>;
