import type { ReactNode } from "react";
import { ACCOUNT_COPY } from "@/config";
import type { Locale } from "@/types";
import { AccountNav } from "./AccountNav";

/** Heading + tab navigation shared by every account page. */
export function AccountShell({ locale, title, children }: { locale: Locale; title: string; children: ReactNode }) {
  return (
    <section className="wrap" style={{ paddingTop: 48, paddingBottom: 120 }}>
      <div className="mono eyebrow">{ACCOUNT_COPY.eyebrow[locale]}</div>
      <h1 className="serif h2 md">{title}</h1>
      <AccountNav />
      <div style={{ marginTop: 32 }}>{children}</div>
    </section>
  );
}
