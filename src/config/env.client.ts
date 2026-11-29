import { clientEnvSchema, type ClientEnv } from "@/schemas";

/**
 * Validated public client configuration.
 * Uses explicit literal property reads so Next.js can inline NEXT_PUBLIC_* values.
 */
function parseClientEnv(): ClientEnv {
  const parsed = clientEnvSchema.safeParse({
    NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_DEFAULT_LOCALE: process.env.NEXT_PUBLIC_DEFAULT_LOCALE,
  });

  if (!parsed.success) {
    const formatted = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid public environment configuration: ${formatted}`);
  }

  return parsed.data;
}

export const clientEnv: ClientEnv = parseClientEnv();
