import "server-only";
import { validateServerEnv } from "@/config/env.server";
import { checkDatabaseHealth, type DatabaseHealthStatus } from "@/db";

export interface SystemHealthReport {
  status: "ok" | "degraded";
  timestamp: string;
  environment: {
    valid: boolean;
    missingOrInvalidKeys: string[];
  };
  database: DatabaseHealthStatus;
}

/**
 * Computes system readiness for environment configuration and PostgreSQL connectivity.
 * Never exposes secrets or raw connection strings.
 */
export async function getSystemHealthReport(): Promise<SystemHealthReport> {
  const envResult = validateServerEnv();
  const database = await checkDatabaseHealth();

  const isHealthy = envResult.success && database.connected;

  return {
    status: isHealthy ? "ok" : "degraded",
    timestamp: new Date().toISOString(),
    environment: {
      valid: envResult.success,
      missingOrInvalidKeys: envResult.success
        ? []
        : envResult.missingOrInvalidKeys,
    },
    database,
  };
}
