import { vi } from "vitest";

// `"use cache"` is a plain string outside the Next.js compiler; its helpers become no-ops.
vi.mock("next/cache", () => ({
  cacheLife: () => {},
  cacheTag: () => {},
  updateTag: () => {},
  revalidateTag: () => {},
}));
