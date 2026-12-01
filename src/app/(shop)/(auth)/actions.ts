"use server";

import { AuthError, CredentialsSignin } from "next-auth";
import { redirect } from "next/navigation";
import { getRequestLocale } from "@/config/locale.server";
import { signIn, signOut } from "@/lib/auth";
import { getServerSession } from "@/lib/auth";
import { RATE_LIMITS, checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/schemas/auth.schema";
import { AppError } from "@/services/base.service";
import {
  registerUser,
  requestPasswordReset,
  resetPassword,
  sendVerificationEmail,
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

  redirect(safeRedirect(form.get("callbackUrl")));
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

  if (!checkRateLimit(`register:${await getClientIp()}`, RATE_LIMITS.register).ok) {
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

  // Sign the new customer straight in; verification can happen from the inbox later.
  await signIn("credentials", { email: parsed.data.email, password: parsed.data.password, redirect: false });
  redirect("/account?welcome=1");
}

export async function logoutAction(): Promise<void> {
  await signOut({ redirect: false });
  redirect("/");
}

export async function forgotPasswordAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const input = { email: str(form, "email") };
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsOf(parsed.error.issues), email: input.email };
  }

  const ip = await getClientIp();
  if (!checkRateLimit(`reset:${ip}:${parsed.data.email}`, RATE_LIMITS.passwordReset).ok) {
    return { status: "error", error: "rate_limited", email: input.email };
  }

  try {
    await requestPasswordReset(parsed.data.email, await getRequestLocale());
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

export async function resendVerificationAction(): Promise<AuthFormState> {
  const session = await getServerSession();
  if (!session) return { status: "error", error: "unauthenticated" };
  if (session.user.emailVerified) return { status: "success" };

  if (!checkRateLimit(`verify:${session.user.id}`, RATE_LIMITS.verificationEmail).ok) {
    return { status: "error", error: "rate_limited" };
  }
  try {
    await sendVerificationEmail(session.user.email, await getRequestLocale());
    return { status: "success" };
  } catch (error) {
    console.error("[auth] resend verification failed", error);
    return { status: "error", error: "server_error" };
  }
}

export async function googleSignInAction(form: FormData): Promise<void> {
  await signIn("google", { redirectTo: safeRedirect(form.get("callbackUrl")) });
}
