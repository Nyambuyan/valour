import { resetTestDatabase } from "./reset-test-db";

/** Fresh, seeded test database before every Vitest run. */
export default function setup() {
  resetTestDatabase();
}
