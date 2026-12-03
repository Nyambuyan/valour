import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ADMIN_ROUTES, STORE_ROUTES } from "@/constants";
import type { Locale } from "@/types";
import { SessionActivity } from "@/components/auth/SessionActivity";
import { AdminNav } from "./AdminNav";

export interface AdminShellProps {
  locale: Locale;
  children: ReactNode;
}

/** Admin chrome: wordmark, section nav, link back to the storefront. */
export function AdminShell({ children }: AdminShellProps) {
  return (
    <div className="vl adm">
      <aside className="adm-side">
        <Link href={ADMIN_ROUTES.dashboard} className="adm-logo" aria-label="Valour admin">
          <Image src="/images/valour/logo.svg" alt="Valour" width={120} height={12} unoptimized style={{ width: "auto" }} />
          <span className="mono muted">Admin</span>
        </Link>
        <AdminNav />
        <Link href={STORE_ROUTES.home} className="mono lnk adm-store">
          ← Storefront
        </Link>
      </aside>
      <main className="adm-main">{children}</main>
      <SessionActivity signedIn />
    </div>
  );
}
