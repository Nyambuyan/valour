import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthFrame } from "@/components/auth/AuthFrame";
import { LoginForm } from "@/components/auth/AuthForms";
import { AUTH_COPY, authErrorText } from "@/config";
import { getRequestLocale } from "@/config/locale.server";
import { getPendingVerification, getServerSession, isGoogleSignInEnabled } from "@/lib/auth";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

function safePath(value: string | string[] | undefined): string {
  const v = typeof value === "string" ? value : "";
  return v.startsWith("/") && !v.startsWith("//") ? v : "/account";
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const [locale, session, params] = await Promise.all([getRequestLocale(), getServerSession(), searchParams]);
  const callbackUrl = safePath(params.callbackUrl);
  if (session) redirect(callbackUrl);
  if (await getPendingVerification()) redirect(`/verify-email?callbackUrl=${encodeURIComponent(callbackUrl)}`);

  // Auth.js redirects here with ?error=… for OAuth failures.
  const oauthError = typeof params.error === "string" ? params.error : undefined;

  return (
    <AuthFrame eyebrow={AUTH_COPY.loginEyebrow[locale]} title={AUTH_COPY.loginTitle[locale]} lede={AUTH_COPY.loginLede[locale]}>
      {params.reset ? (
        <p className="notice ok" style={{ margin: "0 0 22px" }}>
          {AUTH_COPY.resetDone[locale]}
        </p>
      ) : null}
      {oauthError ? (
        <p className="notice bad" role="alert" style={{ margin: "0 0 22px" }}>
          {authErrorText(oauthError === "AccessDenied" || oauthError === "OAuthAccountNotLinked" ? oauthError : "server_error", locale)}
        </p>
      ) : null}
      <LoginForm callbackUrl={callbackUrl} googleEnabled={isGoogleSignInEnabled()} />
    </AuthFrame>
  );
}
