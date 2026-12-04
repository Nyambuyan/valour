import { describe, expect, it } from "vitest";
import imageLoader from "@/lib/images/loader";

describe("image loader", () => {
  it("asks Cloudinary for a resized, compressed copy in the best format", () => {
    const src = "https://res.cloudinary.com/valour/image/upload/v1733/valour/products/jacket.jpg";
    expect(imageLoader({ src, width: 640 })).toBe("https://res.cloudinary.com/valour/image/upload/f_auto,c_limit,w_640,q_auto/v1733/valour/products/jacket.jpg");
    expect(imageLoader({ src, width: 96, quality: 60 })).toContain("/upload/f_auto,c_limit,w_96,q_60/v1733/");
  });

  it("leaves the store's own artwork and local uploads alone", () => {
    expect(imageLoader({ src: "/images/valour/products/beanie.svg", width: 384 })).toBe("/images/valour/products/beanie.svg?w=384");
    expect(imageLoader({ src: "/uploads/abc.jpg?v=1", width: 384 })).toBe("/uploads/abc.jpg?v=1");
  });
});
