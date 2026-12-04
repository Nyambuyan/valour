"use server";

import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { setCustomerBlocked } from "@/services/admin-customer.service";
import { AppError } from "@/services/base.service";

export type AdminCustomerResult = { ok: true } | { ok: false; error: string };

const inputSchema = z.object({ id: z.cuid(), blocked: z.boolean() });

export async function setCustomerBlockedAction(raw: unknown): Promise<AdminCustomerResult> {
  let session;
  try {
    session = await requireAdmin();
  } catch {
    return { ok: false, error: "forbidden" };
  }
  const parsed = inputSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "not_found" };
  try {
    await setCustomerBlocked(parsed.data.id, parsed.data.blocked, session.user.id);
    return { ok: true };
  } catch (error) {
    if (error instanceof AppError) return { ok: false, error: error.message };
    console.error("[admin-customers] block failed", error);
    return { ok: false, error: "server_error" };
  }
}
