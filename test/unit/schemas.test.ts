import { describe, expect, it } from "vitest";
import { adminProductSchema, imageUrlSchema, type AdminProductInput } from "@/schemas/admin-product.schema";
import { loginSchema, passwordSchema, registerSchema } from "@/schemas/auth.schema";
import { newsletterSignupSchema } from "@/schemas/newsletter.schema";

const firstError = (r: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) =>
  r.success ? null : { path: r.error!.issues[0].path.join("."), message: r.error!.issues[0].message };

describe("passwordSchema", () => {
  it.each([
    ["short1", "password_too_short"],
    ["onlyletters", "password_weak"],
    ["12345678", "password_weak"],
    ["a1" + "x".repeat(71), "password_too_long"],
  ])("rejects %s", (pw, code) => {
    const r = passwordSchema.safeParse(pw);
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].message).toBe(code);
  });

  it("accepts letters + digits, including Mongolian Cyrillic", () => {
    expect(passwordSchema.safeParse("Valour2026").success).toBe(true);
    expect(passwordSchema.safeParse("Өндөрлөг2026").success).toBe(true);
  });
});

describe("auth schemas", () => {
  it("normalises email case and whitespace", () => {
    expect(loginSchema.parse({ email: "  Admin@Valour.MN ", password: "x" }).email).toBe("admin@valour.mn");
  });

  it("requires matching passwords on register", () => {
    const r = registerSchema.safeParse({ name: "Anu", email: "a@b.mn", password: "Valour2026", confirmPassword: "Valour2027" });
    expect(firstError(r)).toEqual({ path: "confirmPassword", message: "password_mismatch" });
  });
});

describe("newsletterSignupSchema", () => {
  it("requires explicit consent", () => {
    expect(newsletterSignupSchema.safeParse({ email: "a@b.mn", consent: false, locale: "mn" }).success).toBe(false);
    expect(newsletterSignupSchema.safeParse({ email: "a@b.mn", consent: true, locale: "mn" }).success).toBe(true);
  });
});

describe("imageUrlSchema", () => {
  it.each([
    "/images/valour/products/heavyweight-hoodie-black.svg",
    "/uploads/3f2b8c1e-0d4a-4b7e-9a51-2c6d8e9f0a1b.webp",
    "https://res.cloudinary.com/valour/image/upload/v1/valour/products/abc.jpg",
  ])("accepts store-owned image %s", (url) => {
    expect(imageUrlSchema.safeParse(url).success).toBe(true);
  });

  it.each([
    "https://evil.example.com/x.png",
    "javascript:alert(1)",
    "/uploads/../.env",
    "//res.cloudinary.com/x/image/upload/a.jpg",
    "http://res.cloudinary.com/valour/image/upload/a.jpg",
    "/uploads/not-a-uuid.png",
  ])("rejects %s", (url) => {
    expect(imageUrlSchema.safeParse(url).success).toBe(false);
  });
});

describe("adminProductSchema", () => {
  const valid: AdminProductInput = {
    nameEn: "Test Piece",
    nameMn: "Туршилт",
    descriptionEn: "Desc",
    descriptionMn: "Тайлбар",
    slug: "test-piece",
    styleCode: "VLR-T01-FW26",
    priceMnt: 100000,
    compareAtPriceMnt: null,
    status: "DRAFT",
    availability: "READY_STOCK",
    preorderDepositPct: null,
    gender: "UNISEX",
    isNew: false,
    isFeatured: false,
    categoryId: "ckv9q1x9c0000qz8h4d1x2y3z",
    collectionId: null,
    dropId: null,
    tagIds: [],
    specs: [],
    sizes: ["S", "M"],
    colors: [{ key: "black", nameEn: "Black", nameMn: "Хар", hex: "#111111", images: ["/images/valour/products/a.svg"] }],
    variants: [{ colorKey: "black", size: "S", stock: 3, priceMnt: null }],
  };

  it("accepts a well-formed product", () => {
    expect(adminProductSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects a compare-at price that isn't higher", () => {
    expect(firstError(adminProductSchema.safeParse({ ...valid, compareAtPriceMnt: 100000 }))).toEqual({
      path: "compareAtPriceMnt",
      message: "compare_at_not_higher",
    });
  });

  it("requires a deposit for pre-order pieces", () => {
    expect(firstError(adminProductSchema.safeParse({ ...valid, availability: "PRE_ORDER" }))?.path).toBe("preorderDepositPct");
  });

  it("rejects duplicate sizes (case-insensitive) and duplicate colour keys", () => {
    expect(firstError(adminProductSchema.safeParse({ ...valid, sizes: ["M", "m"] }))?.message).toBe("duplicate_size");
    expect(
      firstError(adminProductSchema.safeParse({ ...valid, colors: [valid.colors[0], { ...valid.colors[0] }] }))?.message,
    ).toBe("duplicate_color");
  });

  it("rejects stock rows for colours or sizes that don't exist", () => {
    expect(
      firstError(adminProductSchema.safeParse({ ...valid, variants: [{ colorKey: "pink", size: "S", stock: 1, priceMnt: null }] }))?.message,
    ).toBe("variant_mismatch");
  });

  it("rejects negative stock, fractional prices and bad slugs", () => {
    expect(adminProductSchema.safeParse({ ...valid, variants: [{ ...valid.variants[0], stock: -1 }] }).success).toBe(false);
    expect(adminProductSchema.safeParse({ ...valid, priceMnt: 99.5 }).success).toBe(false);
    expect(adminProductSchema.safeParse({ ...valid, slug: "Bad Slug!" }).success).toBe(false);
  });

  it("requires at least one image per colour", () => {
    expect(firstError(adminProductSchema.safeParse({ ...valid, colors: [{ ...valid.colors[0], images: [] }] }))?.message).toBe(
      "image_required",
    );
  });
});

describe("email normalisation (regression)", () => {
  it("accepts pasted emails with surrounding spaces in the drop-list form", () => {
    expect(newsletterSignupSchema.parse({ email: " Anu@Example.com ", consent: true, locale: "en" }).email).toBe("anu@example.com");
  });
});
