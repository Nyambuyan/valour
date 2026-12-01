import type { Metadata } from "next";
import Link from "next/link";
import { AuthFrame } from "@/components/auth/AuthFrame";
import { AUTH_COPY } from "@/config";
import { getRequestLocale } from "@/config/locale.server";
import { verifyEmailSchema } from "@/schemas/auth.schema";
import { verifyEmail, type VerifyEmailResult } from "@/services/auth.service";

export const metadata: Metadata = { title: "Confirm email", robots: { index: false } };

export default async function VerifyEmailPage({ searchParams }: PageProps<"/verify-email">) {
  const [locale, params] = await Promise.all([getRequestLocale(), searchParams]);
  const parsed = verifyEmailSchema.safeParse({ email: params.email, token: params.token });
  const result: VerifyEmailResult = parsed.success ? await verifyEmail(parsed.data.email, parsed.data.token) : "invalid";

  const title =
    result === "verified" ? AUTH_COPY.verifyTitleOk : result === "already_verified" ? AUTH_COPY.verifyTitleAlready : AUTH_COPY.verifyTitleBad;
  const body = result === "invalid" ? AUTH_COPY.verifyBodyBad : AUTH_COPY.verifyBodyOk;

  return (
    <AuthFrame eyebrow={AUTH_COPY.loginEyebrow[locale]} title={title[locale]} lede={body[locale]}>
      <div className="auth-form">
        <Link className="btn block" href={result === "invalid" ? "/login?callbackUrl=/account" : "/account"}>
          <span>{result === "invalid" ? AUTH_COPY.signIn[locale] : AUTH_COPY.account[locale]}</span>
        </Link>
        <Link className="btn ghost block" href="/">
          <span>{AUTH_COPY.continueShopping[locale]}</span>
        </Link>
      </div>
    </AuthFrame>
  );
}
