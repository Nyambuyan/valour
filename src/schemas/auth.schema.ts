import { z } from "zod";

/**
 * Auth input schemas. Error messages are stable codes; the UI maps them to
 * localized copy (see AUTH_COPY.errors).
 */

// Trim/lowercase BEFORE validating: pasted or autofilled emails often carry spaces.
const email = z.string().trim().toLowerCase().pipe(z.email("invalid_email").max(254, "invalid_email"));

/** At least 8 characters with a letter and a digit; bcrypt only reads 72 bytes. */
export const passwordSchema = z
  .string()
  .min(8, "password_too_short")
  .max(72, "password_too_long")
  .regex(/[A-Za-zА-Яа-яЁёӨөҮү]/, "password_weak")
  .regex(/\d/, "password_weak");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "password_required").max(72, "password_too_long"),
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "name_required").max(80, "name_required"),
    email,
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "password_mismatch",
  });

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({
    token: z.string().min(20, "invalid_token").max(200, "invalid_token"),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "password_mismatch",
  });

/** "123 456", "123-456" and "123456" all count; anything else isn't a code. */
export const verifyCodeSchema = z.object({
  code: z
    .string()
    .transform((v) => v.replace(/[\s-]/g, ""))
    .pipe(z.string().regex(/^\d{6}$/, "invalid_code")),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
