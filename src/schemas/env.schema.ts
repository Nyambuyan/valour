import { z } from "zod";

export const nodeEnvSchema = z.enum(["development", "test", "production"]);
export const envLocaleSchema = z.enum(["mn", "en"]);

/**
 * Public environment variables safe to expose to the browser bundle.
 * Must NEVER include secrets, database credentials, or payment keys.
 */
export const clientEnvSchema = z.object({
  NEXT_PUBLIC_APP_NAME: z.string().trim().min(1).default("VALOUR"),
  NEXT_PUBLIC_APP_URL: z.url().default("http://localhost:3000"),
  NEXT_PUBLIC_DEFAULT_LOCALE: envLocaleSchema.default("mn"),
});

/**
 * Server-only environment variables validated at runtime via `getServerEnv()`.
 */
export const serverEnvSchema = z.object({
  NODE_ENV: nodeEnvSchema.default("development"),
  DATABASE_URL: z
    .string()
    .trim()
    .min(1, "DATABASE_URL is required")
    .refine(
      (value) =>
        value.startsWith("postgresql://") || value.startsWith("postgres://"),
      "DATABASE_URL must be a PostgreSQL connection string",
    ),
  AUTH_SECRET: z
    .string()
    .min(32, "AUTH_SECRET must be at least 32 characters long"),
  AUTH_SESSION_TTL_SECONDS: z.coerce
    .number()
    .int()
    .positive()
    .default(60 * 60 * 24 * 7),
  QPAY_BASE_URL: z.url().default("https://merchant.qpay.mn/v2"),
  QPAY_USERNAME: z.string().trim().optional().default(""),
  QPAY_PASSWORD: z.string().optional().default(""),
  QPAY_INVOICE_CODE: z.string().trim().optional().default(""),
  QPAY_WEBHOOK_SECRET: z.string().optional().default(""),
  /** Google OAuth — the Google button is hidden unless both are set. */
  AUTH_GOOGLE_ID: z.string().trim().optional().default(""),
  AUTH_GOOGLE_SECRET: z.string().optional().default(""),
  /** Transactional email via Resend. Without a key, emails are logged to the server console (dev only). */
  RESEND_API_KEY: z.string().optional().default(""),
  EMAIL_FROM: z.string().trim().min(3).default("Valour <no-reply@valour.mn>"),
  /** Cloudinary image storage. When unset, uploads are stored on local disk (development only). */
  CLOUDINARY_CLOUD_NAME: z.string().trim().optional().default(""),
  CLOUDINARY_API_KEY: z.string().trim().optional().default(""),
  CLOUDINARY_API_SECRET: z.string().optional().default(""),
  /**
   * "true" enables the test payment gateway on a deployed site (e.g. a staging
   * demo). It is always available locally; never enable it on the live store.
   */
  PAYMENTS_TEST_MODE: z.enum(["true", "false", ""]).optional().default(""),
  /** Bearer secret for /api/cron/* (Vercel Cron sends it automatically when set). */
  CRON_SECRET: z.string().optional().default(""),
});

export type ClientEnv = z.infer<typeof clientEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;
