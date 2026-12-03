/**
 * Test environment helpers shared by Vitest and Playwright.
 *
 * Tests never touch the development database: TEST_DATABASE_URL is used when
 * set, otherwise DATABASE_URL with "_test" appended to the database name.
 * Anything that resets data refuses to run unless the name ends in "_test".
 */
import { existsSync } from "node:fs";

export function loadDotEnv(): void {
  if (existsSync(".env")) process.loadEnvFile(".env");
}

export function testDatabaseUrl(): string {
  if (process.env.TEST_DATABASE_URL) return process.env.TEST_DATABASE_URL;
  const base = process.env.DATABASE_URL;
  if (!base) throw new Error("Set DATABASE_URL or TEST_DATABASE_URL to run tests");
  const url = new URL(base);
  const db = url.pathname.replace(/^\//, "");
  url.pathname = `/${db.endsWith("_test") ? db : `${db}_test`}`;
  return url.toString();
}

export function assertTestDatabase(url: string): void {
  const db = new URL(url).pathname.replace(/^\//, "");
  if (!db.endsWith("_test")) {
    throw new Error(`Refusing to reset "${db}": test databases must end in "_test"`);
  }
}
