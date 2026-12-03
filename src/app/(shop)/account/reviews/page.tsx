import type { Metadata } from "next";
import { AccountShell } from "@/components/account/AccountShell";
import { ReviewList } from "@/components/account/AccountForms";
import { ACCOUNT_COPY } from "@/config";
import { getRequestLocale } from "@/config/locale.server";
import { requireUserPage } from "@/lib/auth";
import { listReviewableProducts } from "@/services/account.service";

export const metadata: Metadata = { title: "Reviews", robots: { index: false } };

export default async function ReviewsPage() {
  const session = await requireUserPage("/account/reviews");
  const [locale, items] = await Promise.all([getRequestLocale(), listReviewableProducts(session.user.id)]);
  return (
    <AccountShell locale={locale} title={ACCOUNT_COPY.reviewsTitle[locale]}>
      <ReviewList items={items} />
    </AccountShell>
  );
}
