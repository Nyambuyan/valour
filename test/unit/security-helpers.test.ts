import { describe, expect, it } from "vitest";
import { hashToken } from "@/lib/auth/tokens";
import { checkRateLimit, resetRateLimit } from "@/lib/rate-limit";
import { LOCAL_FILE_PATTERN, detectImageKind } from "@/lib/storage/images";

const bytes = (...values: (number | string)[]) =>
  new Uint8Array(values.flatMap((v) => (typeof v === "string" ? [...v].map((c) => c.charCodeAt(0)) : [v])));

describe("detectImageKind (upload sniffing)", () => {
  it("recognises real image signatures", () => {
    expect(detectImageKind(bytes(0xff, 0xd8, 0xff, 0xe0))?.ext).toBe("jpg");
    expect(detectImageKind(bytes(0x89, "PNG", 0x0d, 0x0a))?.ext).toBe("png");
    expect(detectImageKind(bytes("RIFF", 0, 0, 0, 0, "WEBP"))?.ext).toBe("webp");
    expect(detectImageKind(bytes(0, 0, 0, 0x20, "ftypavif"))?.ext).toBe("avif");
  });

  it("rejects SVG, HTML and anything else regardless of file name", () => {
    expect(detectImageKind(bytes('<svg xmlns="http://www.w3.org/2000/svg">'))).toBeNull();
    expect(detectImageKind(bytes("<!doctype html>"))).toBeNull();
    expect(detectImageKind(bytes("GIF89a"))).toBeNull();
    expect(detectImageKind(new Uint8Array())).toBeNull();
  });

  it("only serves uuid-named local files", () => {
    expect(LOCAL_FILE_PATTERN.test("3f2b8c1e-0d4a-4b7e-9a51-2c6d8e9f0a1b.png")).toBe(true);
    expect(LOCAL_FILE_PATTERN.test("../.env")).toBe(false);
    expect(LOCAL_FILE_PATTERN.test("3f2b8c1e-0d4a-4b7e-9a51-2c6d8e9f0a1b.svg")).toBe(false);
  });
});

describe("checkRateLimit", () => {
  it("allows up to the limit, then blocks until reset", () => {
    const key = `test:${Math.random()}`;
    const rule = { limit: 3, windowMs: 60_000 };
    expect([1, 2, 3].map(() => checkRateLimit(key, rule).ok)).toEqual([true, true, true]);
    const blocked = checkRateLimit(key, rule);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    resetRateLimit(key);
    expect(checkRateLimit(key, rule).ok).toBe(true);
  });

  it("keeps separate counters per key", () => {
    const rule = { limit: 1, windowMs: 60_000 };
    expect(checkRateLimit(`a:${Math.random()}`, rule).ok).toBe(true);
    expect(checkRateLimit(`b:${Math.random()}`, rule).ok).toBe(true);
  });
});

describe("hashToken", () => {
  it("is deterministic and never returns the raw token", () => {
    expect(hashToken("abc")).toBe(hashToken("abc"));
    expect(hashToken("abc")).not.toContain("abc");
    expect(hashToken("abc")).toMatch(/^[0-9a-f]{64}$/);
  });
});
