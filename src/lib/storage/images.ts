import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { clientEnv } from "@/config";
import { getServerEnv } from "@/config/env.server";
import { ValidationError } from "@/services/base.service";

/**
 * Product image storage.
 *
 * - Cloudinary when CLOUDINARY_* is configured (required for production / Vercel,
 *   whose filesystem is read-only and per-instance).
 * - Otherwise local disk under ./uploads, served by /uploads/[file] — for
 *   development and single-server testing only.
 *
 * Files are identified by their bytes, not their name or declared type, and only
 * raster formats are accepted (SVG can carry script).
 */

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

type ImageKind = { ext: "jpg" | "png" | "webp" | "avif"; mime: string };

/** Sniffs the real format from magic bytes. */
export function detectImageKind(bytes: Uint8Array): ImageKind | null {
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.subarray(start, end));
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (bytes[0] === 0x89 && ascii(1, 4) === "PNG") return { ext: "png", mime: "image/png" };
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { ext: "webp", mime: "image/webp" };
  if (ascii(4, 8) === "ftyp" && ["avif", "avis"].includes(ascii(8, 12))) return { ext: "avif", mime: "image/avif" };
  return null;
}

export const LOCAL_UPLOAD_DIR = path.join(process.cwd(), "uploads");
/** uuid + extension only — anything else can never be served or written. */
export const LOCAL_FILE_PATTERN = /^[0-9a-f-]{36}\.(jpg|png|webp|avif)$/;

function cloudinaryConfigured(): boolean {
  const env = getServerEnv();
  return Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET);
}

export function storageMode(): "cloudinary" | "local" {
  return cloudinaryConfigured() ? "cloudinary" : "local";
}

async function uploadToCloudinary(bytes: Uint8Array, kind: ImageKind): Promise<string> {
  const env = getServerEnv();
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const folder = "valour/products";
  // Signed upload: SHA-1 of the sorted params + API secret.
  const signature = createHash("sha1")
    .update(`folder=${folder}&timestamp=${timestamp}${env.CLOUDINARY_API_SECRET}`)
    .digest("hex");

  const form = new FormData();
  form.set("file", new Blob([new Uint8Array(bytes)], { type: kind.mime }));
  form.set("api_key", env.CLOUDINARY_API_KEY);
  form.set("timestamp", timestamp);
  form.set("folder", folder);
  form.set("signature", signature);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(env.CLOUDINARY_CLOUD_NAME)}/image/upload`, {
    method: "POST",
    body: form,
  });
  if (!response.ok) throw new Error(`Cloudinary upload failed (${response.status})`);
  const body = (await response.json()) as { secure_url?: string };
  if (!body.secure_url) throw new Error("Cloudinary response had no secure_url");
  return body.secure_url;
}

async function uploadToLocalDisk(bytes: Uint8Array, kind: ImageKind): Promise<string> {
  const env = getServerEnv();
  const host = new URL(clientEnv.NEXT_PUBLIC_APP_URL).hostname;
  const isLocal = host === "localhost" || host === "127.0.0.1";
  if (env.NODE_ENV === "production" && !isLocal) {
    throw new Error("Image storage is not configured — set CLOUDINARY_* for production");
  }
  const name = `${randomUUID()}.${kind.ext}`;
  await mkdir(LOCAL_UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(LOCAL_UPLOAD_DIR, name), bytes);
  return `/uploads/${name}`;
}

/** Validates and stores an uploaded image, returning its public URL. */
export async function storeProductImage(file: File): Promise<string> {
  if (file.size === 0) throw new ValidationError("empty_file");
  if (file.size > MAX_IMAGE_BYTES) throw new ValidationError("file_too_large");

  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = detectImageKind(bytes);
  if (!kind) throw new ValidationError("unsupported_type");

  return storageMode() === "cloudinary" ? uploadToCloudinary(bytes, kind) : uploadToLocalDisk(bytes, kind);
}

/** Reads a locally stored upload (development storage only). */
export async function readLocalUpload(name: string): Promise<{ bytes: Buffer; mime: string } | null> {
  if (!LOCAL_FILE_PATTERN.test(name)) return null;
  try {
    const bytes = await readFile(path.join(LOCAL_UPLOAD_DIR, name));
    const kind = detectImageKind(bytes);
    return kind ? { bytes, mime: kind.mime } : null;
  } catch {
    return null;
  }
}
