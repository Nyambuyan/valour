import { z } from "zod";

export const nodeEnvSchema = z.enum(["development", "test", "production"]);
export const envLocaleSchema = z.enum(["mn", "en"]);

/**
 * Public environment variables safe to expose to the browser bundle.
 * Must NEVER include secrets, database credentials, or payment keys.
 */
export const clientEnvSchema = z.object({
  NEXT_PUBLIC_APP_NAME: z.string().trim().min(1).default("NOIR ULN"),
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
});

export type ClientEnv = z.infer<typeof clientEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;
