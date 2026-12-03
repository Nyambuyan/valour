import path from "node:path";
import { defineConfig } from "vitest/config";
import { loadDotEnv, testDatabaseUrl } from "./test/support/test-env";

loadDotEnv();
const databaseUrl = testDatabaseUrl();

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
      "server-only": path.resolve(__dirname, "test/support/server-only.ts"),
    },
  },
  test: {
    include: ["test/unit/**/*.test.ts", "test/integration/**/*.test.ts"],
    environment: "node",
    setupFiles: ["test/support/vitest-setup.ts"],
    globalSetup: ["test/support/vitest-global-setup.ts"],
    // Integration tests share one database; run files one at a time.
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 120_000,
    env: {
      ...process.env,
      DATABASE_URL: databaseUrl,
      NODE_ENV: "test",
      NEXT_PUBLIC_APP_URL: "http://localhost:3200",
    },
  },
});
