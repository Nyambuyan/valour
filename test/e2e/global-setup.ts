import { resetTestDatabase } from "../support/reset-test-db";

/** Clean, seeded test database before the e2e run. */
export default function globalSetup() {
  resetTestDatabase();
}
