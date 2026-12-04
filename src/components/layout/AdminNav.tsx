"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/admin", label: "Dashboard", exact: true },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/reviews", label: "Reviews" },
] as const;

/** Sections arriving with later build steps; shown so the roadmap is visible. */
const UPCOMING = ["Customers"];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav className="adm-nav" aria-label="Admin">
      {ITEMS.map((item) => {
        const active = "exact" in item ? pathname === item.href : pathname.startsWith(item.href);
        return (
          <Link key={item.href} href={item.href} className={cn("cap", active && "on")} aria-current={active ? "page" : undefined}>
            {item.label}
          </Link>
        );
      })}
      {UPCOMING.map((label) => (
        <span key={label} className="cap soon" aria-disabled="true">
          {label} <i className="mono">soon</i>
        </span>
      ))}
    </nav>
  );
}
