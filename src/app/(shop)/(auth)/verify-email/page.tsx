import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthFrame } from "@/components/auth/AuthFrame";
import { VerifyCodeForm } from "@/components/auth/AuthForms";
import { AUTH_COPY } from "@/config";
import { getRequestLocale } from "@/config/locale.server";
import { getPendingVerification, getServerSession } from "@/lib/auth";

export const metadata: Metadata = { title: "Confirm email", robots: { index: false } };

function safePath(value: string | string[] | undefined): string {
  const v = typeof value === "string" ? value : "";
  return v.startsWith("/") && !v.startsWith("//") ? v : "/account";
}

/** Enter the 6-digit code emailed at sign-up. Only for signed-in, unconfirmed accounts. */
export default async function VerifyEmailPage({ searchParams }: PageProps<"/verify-email">) {
  const [locale, params, pending] = await Promise.all([getRequestLocale(), searchParams, getPendingVerification()]);
  const callbackUrl = safePath(params.callbackUrl);
  if (!pending) {
    redirect((await getServerSession()) ? callbackUrl : `/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  }

  return (
    <AuthFrame
      eyebrow={AUTH_COPY.verifyEyebrow[locale]}
      title={AUTH_COPY.verifyTitle[locale]}
      lede={`${AUTH_COPY.verifyLede[locale]} ${pending.email}. ${AUTH_COPY.verifyHelp[locale]}`}
    >
      <VerifyCodeForm callbackUrl={callbackUrl} />
    </AuthFrame>
  );
}
