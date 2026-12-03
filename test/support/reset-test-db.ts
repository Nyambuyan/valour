/**
 * Prepares the test database: applies migrations (non-destructive
 * `prisma migrate deploy`) and reloads the demo seed. Used by Vitest's and
 * Playwright's global setup and by `npm run db:test:reset`.
 *
 * The seed clears rows before inserting, so this refuses to run unless the
 * target database name ends in "_test".
 */
import { execFileSync } from "node:child_process";
import { assertTestDatabase, loadDotEnv, testDatabaseUrl } from "./test-env";

export function resetTestDatabase(): string {
  loadDotEnv();
  const url = testDatabaseUrl();
  assertTestDatabase(url);
  const env = { ...process.env, DATABASE_URL: url };
  execFileSync("npx", ["prisma", "migrate", "deploy"], { stdio: "pipe", env });
  execFileSync("npx", ["tsx", "prisma/seed.ts"], { stdio: "pipe", env });
  return url;
}

if (process.argv[1]?.endsWith("reset-test-db.ts")) {
  const url = resetTestDatabase();
  console.log(`Test database ready: ${new URL(url).pathname.slice(1)}`);
}
