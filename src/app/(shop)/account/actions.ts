"use server";

import { z } from "zod";
import { getServerSession, signIn } from "@/lib/auth";
import { RATE_LIMITS, checkRateLimit } from "@/lib/rate-limit";
import {
  changePasswordSchema,
  profileSchema,
  returnRequestSchema,
  reviewSchema,
  savedAddressSchema,
} from "@/schemas/account.schema";
import {
  changePassword,
  deleteAddress,
  requestReturn,
  saveAddress,
  setDefaultAddress,
  submitReview,
  updateProfile,
} from "@/services/account.service";
import { AppError } from "@/services/base.service";

/**
 * Account actions. Every one requires a session and validates its input on the
 * server; results carry error codes mapped to copy in ACCOUNT_COPY.errors.
 */
export type AccountResult = { ok: true } | { ok: false; error: string; fieldErrors?: Record<string, string> };

function fieldErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const out: Record<string, string> = {};
  for (const i of issues) out[i.path.join(".") || "form"] ??= i.message;
  return out;
}

async function run(fn: (userId: string) => Promise<unknown>): Promise<AccountResult> {
  const session = await getServerSession();
  if (!session) return { ok: false, error: "unauthenticated" };
  try {
    await fn(session.user.id);
    return { ok: true };
  } catch (error) {
    if (error instanceof AppError) return { ok: false, error: error.message };
    console.error("[account] action failed", error);
    return { ok: false, error: "server_error" };
  }
}

export async function updateProfileAction(raw: unknown): Promise<AccountResult> {
  const parsed = profileSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "validation", fieldErrors: fieldErrors(parsed.error.issues) };
  return run((userId) => updateProfile(userId, parsed.data));
}

export async function changePasswordAction(raw: unknown): Promise<AccountResult> {
  const parsed = changePasswordSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "validation", fieldErrors: fieldErrors(parsed.error.issues) };
  const session = await getServerSession();
  if (!session) return { ok: false, error: "unauthenticated" };
  if (!checkRateLimit(`pwchange:${session.user.id}`, RATE_LIMITS.login).ok) return { ok: false, error: "rate_limited" };

  try {
    const email = await changePassword(session.user.id, parsed.data.currentPassword, parsed.data.password);
    // Other devices are now signed out; keep this browser signed in.
    await signIn("credentials", { email, password: parsed.data.password, redirect: false });
    return { ok: true };
  } catch (error) {
    if (error instanceof AppError) return { ok: false, error: error.message, fieldErrors: error.message === "wrong_password" ? { currentPassword: "wrong_password" } : undefined };
    console.error("[account] password change failed", error);
    return { ok: false, error: "server_error" };
  }
}

const idSchema = z.cuid();

export async function saveAddressAction(raw: unknown, id?: string): Promise<AccountResult> {
  const parsed = savedAddressSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "validation", fieldErrors: fieldErrors(parsed.error.issues) };
  if (id !== undefined && !idSchema.safeParse(id).success) return { ok: false, error: "validation" };
  return run((userId) => saveAddress(userId, parsed.data, id));
}

export async function deleteAddressAction(id: string): Promise<AccountResult> {
  if (!idSchema.safeParse(id).success) return { ok: false, error: "validation" };
  return run((userId) => deleteAddress(userId, id));
}

export async function setDefaultAddressAction(id: string): Promise<AccountResult> {
  if (!idSchema.safeParse(id).success) return { ok: false, error: "validation" };
  return run((userId) => setDefaultAddress(userId, id));
}

export async function requestReturnAction(raw: unknown): Promise<AccountResult> {
  const parsed = returnRequestSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "validation", fieldErrors: fieldErrors(parsed.error.issues) };
  return run((userId) => requestReturn(userId, parsed.data));
}

export async function submitReviewAction(raw: unknown): Promise<AccountResult> {
  const parsed = reviewSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "validation", fieldErrors: fieldErrors(parsed.error.issues) };
  return run((userId) => submitReview(userId, parsed.data));
}
