import type { Metadata } from "next";
import { AccountShell } from "@/components/account/AccountShell";
import { PasswordForm, ProfileForm } from "@/components/account/AccountForms";
import { ACCOUNT_COPY } from "@/config";
import { getRequestLocale } from "@/config/locale.server";
import { requireUserPage } from "@/lib/auth";
import { getProfile } from "@/services/account.service";

export const metadata: Metadata = { title: "Profile", robots: { index: false } };

export default async function ProfilePage() {
  const session = await requireUserPage("/account/profile");
  const [locale, profile] = await Promise.all([getRequestLocale(), getProfile(session.user.id)]);
  return (
    <AccountShell locale={locale} title={ACCOUNT_COPY.nav.profile[locale]}>
      <div className="acc-grid even">
        <ProfileForm initial={{ name: profile.name, email: profile.email, phone: profile.phone, locale: profile.locale }} />
        <PasswordForm hasPassword={profile.hasPassword} />
      </div>
    </AccountShell>
  );
}
