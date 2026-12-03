"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ACCOUNT_COPY } from "@/config";
import { cn } from "@/lib/utils";
import { useStorefront } from "@/components/storefront/StorefrontProvider";

const ITEMS = [
  { href: "/account", label: ACCOUNT_COPY.nav.overview, exact: true },
  { href: "/account/orders", label: ACCOUNT_COPY.nav.orders },
  { href: "/account/addresses", label: ACCOUNT_COPY.nav.addresses },
  { href: "/account/reviews", label: ACCOUNT_COPY.nav.reviews },
  { href: "/account/profile", label: ACCOUNT_COPY.nav.profile },
];

export function AccountNav() {
  const { t } = useStorefront();
  const pathname = usePathname();
  return (
    <nav className="gfs acc-nav" aria-label={t(ACCOUNT_COPY.eyebrow)}>
      {ITEMS.map((item) => {
        const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
        return (
          <Link key={item.href} href={item.href} className={cn("gf", active && "on")} aria-current={active ? "page" : undefined}>
            {t(item.label)}
          </Link>
        );
      })}
    </nav>
  );
}
