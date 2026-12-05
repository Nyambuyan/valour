"use client";

import { shrinkForUpload } from "@/lib/images/shrink";
import type { ApiResponse } from "@/types";

/** Fired when an upload or save finds the admin signed out (e.g. 10 idle minutes). */
export const SIGNED_OUT_EVENT = "valour:admin-signed-out";

export type UploadResult = { ok: true; url: string } | { ok: false; reason: "signed_out" | "message"; message: string };

/**
 * Shrinks a photo in the browser and uploads it to /api/admin/uploads.
 * A signed-out answer fires SIGNED_OUT_EVENT so the page can say so once.
 */
export async function uploadAdminImage(file: File): Promise<UploadResult> {
  try {
    const body = new FormData();
    body.set("file", await shrinkForUpload(file));
    const res = await fetch("/api/admin/uploads", { method: "POST", body });
    if (res.status === 401 || res.status === 403) {
      window.dispatchEvent(new Event(SIGNED_OUT_EVENT));
      return { ok: false, reason: "signed_out", message: "Signed out" };
    }
    if (res.status === 413) return { ok: false, reason: "message", message: `${file.name}: too large to upload — try a smaller photo` };
    const json = (await res.json()) as ApiResponse<{ url: string }>;
    if (json.success) return { ok: true, url: json.data.url };
    const message =
      json.error.message === "unsupported_type"
        ? `${file.name}: use JPG, PNG, WebP or AVIF`
        : json.error.message === "file_too_large"
          ? `${file.name}: larger than 8 MB`
          : `${file.name}: ${json.error.message}`;
    return { ok: false, reason: "message", message };
  } catch {
    return { ok: false, reason: "message", message: `${file.name}: upload failed` };
  }
}
