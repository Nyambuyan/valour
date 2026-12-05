"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { deleteReviewAction, setReviewStatusAction, type AdminReviewResult } from "@/app/(admin)/admin/reviews/actions";
import { toast } from "@/stores";

const ERRORS: Record<string, string> = {
  forbidden: "Only admins can do this.",
  signed_out: "You were signed out (10 minutes without activity). Sign in again in a new tab, then try again.",
  not_found: "This review no longer exists — the page has been refreshed.",
};

/** Approve / reject / delete buttons for one review. */
export function ReviewModeration({ id, status, author }: { id: string; status: "PENDING" | "APPROVED" | "REJECTED"; author: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const run = (fn: () => Promise<AdminReviewResult>, success: string) =>
    startTransition(async () => {
      const r = await fn();
      if (r.ok) toast.success(success);
      else toast.error(ERRORS[r.error] ?? "Something went wrong — try again.");
      router.refresh();
    });

  return (
    <div className="adm-bar" style={{ margin: 0 }}>
      {status !== "APPROVED" ? (
        <button type="button" className="btn sm" disabled={pending} onClick={() => run(() => setReviewStatusAction(id, "APPROVED"), "Published on the product page.")}>
          <span>Approve</span>
        </button>
      ) : null}
      {status !== "REJECTED" ? (
        <button type="button" className="btn ghost sm" disabled={pending} onClick={() => run(() => setReviewStatusAction(id, "REJECTED"), "Hidden from the product page.")}>
          <span>{status === "APPROVED" ? "Unpublish" : "Reject"}</span>
        </button>
      ) : null}
      <button
        type="button"
        className="mono lnk adm-danger"
        disabled={pending}
        onClick={() => {
          if (window.confirm(`Delete ${author}'s review for good? This can't be undone.`)) run(() => deleteReviewAction(id), "Review deleted.");
        }}
      >
        Delete
      </button>
    </div>
  );
}
