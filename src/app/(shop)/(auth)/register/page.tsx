import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthFrame } from "@/components/auth/AuthFrame";
import { RegisterForm } from "@/components/auth/AuthForms";
import { AUTH_COPY } from "@/config";
import { getRequestLocale } from "@/config/locale.server";
import { getServerSession, isGoogleSignInEnabled } from "@/lib/auth";

export const metadata: Metadata = { title: "Create account", robots: { index: false } };

export default async function RegisterPage() {
  const [locale, session] = await Promise.all([getRequestLocale(), getServerSession()]);
  if (session) redirect("/account");

  return (
    <AuthFrame eyebrow={AUTH_COPY.loginEyebrow[locale]} title={AUTH_COPY.registerTitle[locale]} lede={AUTH_COPY.registerLede[locale]}>
      <RegisterForm googleEnabled={isGoogleSignInEnabled()} />
    </AuthFrame>
  );
}
