import "server-only";
import { serverEnvSchema, type ServerEnv } from "@/schemas";

export type ServerEnvValidationResult =
  | { success: true; data: ServerEnv }
  | { success: false; missingOrInvalidKeys: string[]; summary: string };

let cachedServerEnv: ServerEnv | null = null;

/**
 * Non-throwing server environment validation for health checks and diagnostics.
 * Never returns secret values.
 */
export function validateServerEnv(): ServerEnvValidationResult {
  const parsed = serverEnvSchema.safeParse({
    NODE_ENV: process.env.NODE_ENV,
    DATABASE_URL: process.env.DATABASE_URL,
    AUTH_SECRET: process.env.AUTH_SECRET,
    AUTH_SESSION_TTL_SECONDS: process.env.AUTH_SESSION_TTL_SECONDS,
    QPAY_BASE_URL: process.env.QPAY_BASE_URL,
    QPAY_USERNAME: process.env.QPAY_USERNAME,
    QPAY_PASSWORD: process.env.QPAY_PASSWORD,
    QPAY_INVOICE_CODE: process.env.QPAY_INVOICE_CODE,
    QPAY_WEBHOOK_SECRET: process.env.QPAY_WEBHOOK_SECRET,
    AUTH_GOOGLE_ID: process.env.AUTH_GOOGLE_ID,
    AUTH_GOOGLE_SECRET: process.env.AUTH_GOOGLE_SECRET,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    EMAIL_FROM: process.env.EMAIL_FROM,
    CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
    PAYMENTS_TEST_MODE: process.env.PAYMENTS_TEST_MODE,
    CRON_SECRET: process.env.CRON_SECRET,
  });

  if (!parsed.success) {
    const missingOrInvalidKeys = Array.from(
      new Set(parsed.error.issues.map((issue) => issue.path.join(".") || "env")),
    );
    const summary = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    return {
      success: false,
      missingOrInvalidKeys,
      summary,
    };
  }

  cachedServerEnv = parsed.data;
  return {
    success: true,
    data: parsed.data,
  };
}

/**
 * Returns validated server-only environment configuration or throws a clear startup error.
 */
export function getServerEnv(): ServerEnv {
  if (cachedServerEnv) {
    return cachedServerEnv;
  }

  const result = validateServerEnv();
  if (!result.success) {
    throw new Error(
      `Invalid server environment configuration: ${result.summary}. ` +
        "Locally, copy .env.example to .env. On a host (e.g. Vercel), add these as environment " +
        "variables for both Build and Runtime — the build reads the database to prerender cached pages.",
    );
  }

  return result.data;
}
