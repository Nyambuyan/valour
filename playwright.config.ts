import { defineConfig, devices } from "@playwright/test";
import { loadDotEnv, testDatabaseUrl } from "./test/support/test-env";

loadDotEnv();
const PORT = 3200;
const baseURL = `http://localhost:${PORT}`;

/**
 * End-to-end tests run a production build against the seeded test database.
 *   npm run test:e2e
 */
export default defineConfig({
  testDir: "test/e2e",
  globalSetup: "./test/e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    locale: "en-US",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /storefront\.spec\.ts/ },
  ],
  webServer: {
    command: `npm run build && npx next start -p ${PORT}`,
    url: baseURL,
    timeout: 240_000,
    reuseExistingServer: !process.env.CI,
    env: {
      // .env sets NODE_ENV=development; a production build must not inherit it.
      NODE_ENV: "production",
      DATABASE_URL: testDatabaseUrl(),
      NEXT_PUBLIC_APP_URL: baseURL,
    },
  },
});
