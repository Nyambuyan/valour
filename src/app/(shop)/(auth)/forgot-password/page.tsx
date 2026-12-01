import type { Metadata } from "next";
import { AuthFrame } from "@/components/auth/AuthFrame";
import { ForgotPasswordForm } from "@/components/auth/AuthForms";
import { AUTH_COPY } from "@/config";
import { getRequestLocale } from "@/config/locale.server";

export const metadata: Metadata = { title: "Forgot password", robots: { index: false } };

export default async function ForgotPasswordPage() {
  const locale = await getRequestLocale();
  return (
    <AuthFrame eyebrow={AUTH_COPY.loginEyebrow[locale]} title={AUTH_COPY.forgotTitle[locale]} lede={AUTH_COPY.forgotLede[locale]}>
      <ForgotPasswordForm />
    </AuthFrame>
  );
}
