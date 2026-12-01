import "server-only";
import { Prisma, PrismaClient } from "@prisma/client";
import { getServerEnv, validateServerEnv } from "@/config/env.server";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient(): PrismaClient {
  const env = getServerEnv();

  return new PrismaClient({
    datasourceUrl: env.DATABASE_URL,
    log:
      env.NODE_ENV === "development"
        ? ["query", "warn", "error"]
        : ["warn", "error"],
  });
}

/**
 * Returns the singleton PrismaClient instance after validating server environment variables.
 */
export function getPrismaClient(): PrismaClient {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = createPrismaClient();
  }

  return globalForPrisma.prisma;
}

/**
 * Executes multiple database operations atomically within a single PostgreSQL transaction.
 */
export async function runInTransaction<T>(
  operation: (tx: Prisma.TransactionClient) => Promise<T>,
  options?: { timeoutMs?: number },
): Promise<T> {
  const client = getPrismaClient();
  return client.$transaction(operation, options?.timeoutMs ? { timeout: options.timeoutMs, maxWait: 10_000 } : undefined);
}

export interface DatabaseHealthStatus {
  connected: boolean;
  latencyMs: number | null;
  error: string | null;
}

/**
 * Performs a safe `SELECT 1` connectivity check against PostgreSQL.
 * Never exposes database credentials or connection strings.
 */
export async function checkDatabaseHealth(): Promise<DatabaseHealthStatus> {
  const envCheck = validateServerEnv();
  if (!envCheck.success) {
    return {
      connected: false,
      latencyMs: null,
      error: "Server environment configuration is incomplete",
    };
  }

  const startedAt = Date.now();
  try {
    const client = getPrismaClient();
    await client.$queryRaw`SELECT 1`;
    return {
      connected: true,
      latencyMs: Date.now() - startedAt,
      error: null,
    };
  } catch {
    return {
      connected: false,
      latencyMs: Date.now() - startedAt,
      error: "Database connection failed",
    };
  }
}
