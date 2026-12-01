"use server";

import { newsletterSignupSchema } from "@/schemas/newsletter.schema";
import { subscribeToDropList } from "@/services/newsletter.service";

export type DropListResult =
  | { ok: true }
  | { ok: false; error: "invalid_email" | "consent_required" | "server_error" };

/** Server action behind the "(05) — The drop list" form. */
export async function joinDropList(input: {
  email: string;
  consent: boolean;
  locale: string;
}): Promise<DropListResult> {
  const parsed = newsletterSignupSchema.safeParse(input);
  if (!parsed.success) {
    const fields = new Set(parsed.error.issues.map((issue) => issue.path[0]));
    return { ok: false, error: fields.has("email") ? "invalid_email" : "consent_required" };
  }

  try {
    await subscribeToDropList(parsed.data);
    return { ok: true };
  } catch (error) {
    console.error("[drop-list] subscribe failed", error);
    return { ok: false, error: "server_error" };
  }
}
