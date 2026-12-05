"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { setCustomerBlockedAction } from "@/app/(admin)/admin/customers/actions";
import { toast } from "@/stores";

const ERRORS: Record<string, string> = {
  cannot_block_self: "You can't block your own account.",
  cannot_block_admin: "Admin accounts can't be blocked here.",
  forbidden: "Only admins can do this.",
  signed_out: "You were signed out (10 minutes without activity). Sign in again in a new tab, then try again.",
  not_found: "Unknown customer.",
};

export function CustomerBlockButton({ id, name, blocked }: { id: string; name: string; blocked: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const run = () => {
    const question = blocked
      ? `Unblock ${name}? They'll be able to sign in and order again.`
      : `Block ${name}? They'll be signed out everywhere and can't sign in or place orders (not even as a guest with this email).`;
    if (!window.confirm(question)) return;
    startTransition(async () => {
      const r = await setCustomerBlockedAction({ id, blocked: !blocked });
      if (r.ok) toast.success(blocked ? "Customer unblocked." : "Customer blocked and signed out.");
      else toast.error(ERRORS[r.error] ?? "Something went wrong — try again.");
      router.refresh();
    });
  };
  return (
    <button type="button" className={blocked ? "btn ghost sm" : "btn ghost sm adm-danger"} disabled={pending} onClick={run}>
      <span>{blocked ? "Unblock customer" : "Block customer"}</span>
    </button>
  );
}
