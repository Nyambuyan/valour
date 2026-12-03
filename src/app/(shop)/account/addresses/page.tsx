import type { Metadata } from "next";
import { AccountShell } from "@/components/account/AccountShell";
import { AddressBook } from "@/components/account/AccountForms";
import { ACCOUNT_COPY } from "@/config";
import { getRequestLocale } from "@/config/locale.server";
import { requireUserPage } from "@/lib/auth";
import { listUserAddresses } from "@/services/address.service";
import { getPrismaClient } from "@/db";

export const metadata: Metadata = { title: "Addresses", robots: { index: false } };

export default async function AddressesPage() {
  const session = await requireUserPage("/account/addresses");
  const [locale, addresses] = await Promise.all([getRequestLocale(), listUserAddresses(session.user.id)]);
  const defaultId =
    (await getPrismaClient().address.findFirst({ where: { userId: session.user.id, isDefault: true }, select: { id: true } }))?.id ?? null;
  return (
    <AccountShell locale={locale} title={ACCOUNT_COPY.addressesTitle[locale]}>
      <AddressBook addresses={addresses} defaultId={defaultId} />
    </AccountShell>
  );
}
