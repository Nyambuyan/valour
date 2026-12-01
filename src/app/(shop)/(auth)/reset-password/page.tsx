import type { Metadata } from "next";
import Link from "next/link";
import { AuthFrame } from "@/components/auth/AuthFrame";
import { ResetPasswordForm } from "@/components/auth/AuthForms";
import { AUTH_COPY } from "@/config";
import { getRequestLocale } from "@/config/locale.server";
import { isPasswordResetTokenValid } from "@/services/auth.service";

export const metadata: Metadata = { title: "Reset password", robots: { index: false } };

export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const [locale, params] = await Promise.all([getRequestLocale(), searchParams]);
  const token = typeof params.token === "string" ? params.token : "";
  const valid = token.length >= 20 && token.length <= 200 && (await isPasswordResetTokenValid(token));

  return (
    <AuthFrame eyebrow={AUTH_COPY.loginEyebrow[locale]} title={AUTH_COPY.resetTitle[locale]} lede={valid ? AUTH_COPY.resetLede[locale] : undefined}>
      {valid ? (
        <ResetPasswordForm token={token} />
      ) : (
        <div className="auth-form">
          <p className="notice bad" role="alert" style={{ margin: 0 }}>
            {AUTH_COPY.resetInvalid[locale]}
          </p>
          <Link className="btn block" href="/forgot-password">
            <span>{AUTH_COPY.requestNew[locale]}</span>
          </Link>
        </div>
      )}
    </AuthFrame>
  );
}
