"use server";

import { AuthError, CredentialsSignin } from "next-auth";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getRequestLocale } from "@/config/locale.server";
import { emailCodeRequired, getPendingVerification, getServerSession, signIn, signOut } from "@/lib/auth";
import { getPrismaClient } from "@/db";
import { RATE_LIMITS, checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyCodeSchema,
} from "@/schemas/auth.schema";
import { AppError } from "@/services/base.service";
import {
  registerUser,
  requestPasswordReset,
  resetPassword,
  sendVerificationCode,
  verifyEmailCode,
} from "@/services/auth.service";

/**
 * Auth form actions. Each returns a small state object consumed by
 * `useActionState`; error values are codes mapped to copy in AUTH_COPY.errors.
 */
export interface AuthFormState {
  status: "idle" | "error" | "success";
  error?: string;
  fieldErrors?: Record<string, string>;
  /** Echoed back so these fields survive a failed submit (React resets the form). */
  email?: string;
  name?: string;
}

function fieldErrorsOf(issues: { path: PropertyKey[]; message: string }[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}

/** Only same-site relative paths are allowed as post-login destinations. */
function safeRedirect(value: FormDataEntryValue | null): string {
  const path = typeof value === "string" ? value : "";
  return path.startsWith("/") && !path.startsWith("//") && !path.startsWith("/\\") ? path : "/account";
}

const str = (form: FormData, key: string) => String(form.get(key) ?? "");

export async function loginAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const input = { email: str(form, "email"), password: str(form, "password") };
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsOf(parsed.error.issues), email: input.email };
  }

  // Attempts are counted inside the Credentials provider's authorize().
  try {
    await signIn("credentials", { ...parsed.data, redirect: false });
  } catch (error) {
    if (error instanceof CredentialsSignin && error.code === "rate_limited") {
      return { status: "error", error: "rate_limited", email: input.email };
    }
    if (error instanceof AuthError) {
      return { status: "error", error: "invalid_credentials", email: input.email };
    }
    throw error;
  }

  // Password was right but the email was never confirmed: off to the code screen
  // (with a fresh code if the last one is more than a minute old).
  const callbackUrl = safeRedirect(form.get("callbackUrl"));
  const user = await getPrismaClient().user.findUnique({ where: { email: parsed.data.email }, select: { id: true, emailVerified: true } });
  if (user && !user.emailVerified && emailCodeRequired()) {
    await sendVerificationCode(user.id).catch((error) => console.error("[auth] verification code email failed", error));
    redirect(`/verify-email?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  }
  redirect(callbackUrl);
}

export async function registerAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const input = {
    name: str(form, "name"),
    email: str(form, "email"),
    password: str(form, "password"),
    confirmPassword: str(form, "confirmPassword"),
  };
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsOf(parsed.error.issues), email: input.email, name: input.name };
  }

  if (!(await checkRateLimit(`register:${await getClientIp()}`, RATE_LIMITS.register)).ok) {
    return { status: "error", error: "rate_limited", email: input.email };
  }

  try {
    await registerUser(parsed.data, await getRequestLocale());
  } catch (error) {
    if (error instanceof AppError && error.message === "email_taken") {
      return { status: "error", fieldErrors: { email: "email_taken" }, email: input.email, name: input.name };
    }
    console.error("[auth] register failed", error);
    return { status: "error", error: "server_error", email: input.email };
  }

  // Signed in, but the account only opens once the emailed code is entered.
  await signIn("credentials", { email: parsed.data.email, password: parsed.data.password, redirect: false });
  redirect(emailCodeRequired() ? "/verify-email" : "/account?welcome=new");
}

/**
 * Signs out and makes this browser's sign-in unusable on the server too, so a
 * copy of the cookie (e.g. refreshed by a request still in flight) can't bring
 * it back. Side effect: other devices of the same account are signed out too.
 */
async function signOutEverywhere() {
  const user = (await getServerSession())?.user.id ?? (await getPendingVerification())?.userId;
  if (user) {
    // Whole seconds, so a sign-in later in this same second (seconds-precision) still works.
    const cutoff = new Date(Math.floor(Date.now() / 1000) * 1000);
    await getPrismaClient().user.update({ where: { id: user }, data: { sessionsValidAfter: cutoff } });
  }
  await signOut({ redirect: false });
}

export async function logoutAction(): Promise<void> {
  await signOutEverywhere();
  redirect("/");
}

export async function forgotPasswordAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const input = { email: str(form, "email") };
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsOf(parsed.error.issues), email: input.email };
  }

  const ip = await getClientIp();
  if (!(await checkRateLimit(`reset:${ip}:${parsed.data.email}`, RATE_LIMITS.passwordReset)).ok) {
    return { status: "error", error: "rate_limited", email: input.email };
  }

  try {
    await requestPasswordReset(parsed.data.email);
  } catch (error) {
    console.error("[auth] password reset request failed", error);
  }
  // Same answer whether or not the account exists.
  return { status: "success", email: parsed.data.email };
}

export async function resetPasswordAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const parsed = resetPasswordSchema.safeParse({
    token: str(form, "token"),
    password: str(form, "password"),
    confirmPassword: str(form, "confirmPassword"),
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsOf(parsed.error.issues) };
  }

  try {
    await resetPassword(parsed.data);
  } catch (error) {
    if (error instanceof AppError) return { status: "error", error: "invalid_token" };
    console.error("[auth] password reset failed", error);
    return { status: "error", error: "server_error" };
  }
  // Every session (including this browser's) was revoked; ask for a fresh sign-in.
  await signOut({ redirect: false });
  redirect("/login?reset=1");
}

export async function verifyCodeAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const pending = await getPendingVerification();
  if (!pending) redirect("/login?callbackUrl=/account");

  const parsed = verifyCodeSchema.safeParse({ code: str(form, "code") });
  if (!parsed.success) return { status: "error", fieldErrors: { code: "invalid_code" } };
  // Backstop on top of the 5-guesses-per-code limit.
  if (!(await checkRateLimit(`verify-code:${pending.userId}`, RATE_LIMITS.verifyCode)).ok) return { status: "error", error: "rate_limited" };

  const result = await verifyEmailCode(pending.userId, parsed.data.code);
  if (result === "verified" || result === "already_verified") {
    // The cookie didn't change, so tell the browser to re-render the header too.
    refresh();
    const next = safeRedirect(form.get("callbackUrl"));
    redirect(next === "/account" ? "/account?welcome=1" : next);
  }
  return { status: "error", fieldErrors: { code: result } };
}

export async function resendCodeAction(): Promise<AuthFormState> {
  const pending = await getPendingVerification();
  if (!pending) return { status: "error", error: "unauthenticated" };
  if (!(await checkRateLimit(`verify:${pending.userId}`, RATE_LIMITS.verificationEmail)).ok) {
    return { status: "error", error: "rate_limited" };
  }
  try {
    const result = await sendVerificationCode(pending.userId);
    if (result === "too_soon") return { status: "error", error: "too_soon" };
    return { status: "success" };
  } catch (error) {
    console.error("[auth] resend code failed", error);
    return { status: "error", error: "email_failed" };
  }
}

/** From the code screen: drop this session and sign in as someone else. */
export async function switchAccountAction(): Promise<void> {
  await signOutEverywhere();
  redirect("/login");
}

export async function googleSignInAction(form: FormData): Promise<void> {
  await signIn("google", { redirectTo: safeRedirect(form.get("callbackUrl")) });
}
