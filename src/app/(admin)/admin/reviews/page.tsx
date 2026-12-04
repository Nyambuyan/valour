import type { Metadata } from "next";
import Link from "next/link";
import { ReviewModeration } from "@/components/admin/ReviewModeration";
import { adminDate } from "@/lib/admin/order-display";
import { requireAdminPage } from "@/lib/auth";
import { REVIEW_FILTERS, listAdminReviews, type ReviewFilter } from "@/services/admin-review.service";

export const metadata: Metadata = { title: "Reviews — Admin", robots: { index: false } };

const FILTER_LABEL: Record<ReviewFilter, string> = {
  PENDING: "Waiting",
  APPROVED: "Published",
  REJECTED: "Rejected",
  ALL: "All",
};
const STATUS_PILL = { PENDING: "DRAFT", APPROVED: "ACTIVE", REJECTED: "ARCHIVED" } as const;

function Stars({ value }: { value: number }) {
  return (
    <span className="adm-stars" aria-label={`${value} out of 5 stars`}>
      {"★★★★★".slice(0, value)}
      <span aria-hidden>{"★★★★★".slice(value)}</span>
    </span>
  );
}

/** Customer reviews: the waiting queue first, oldest first. */
export default async function AdminReviewsPage({ searchParams }: PageProps<"/admin/reviews">) {
  await requireAdminPage("/admin/reviews");
  const sp = await searchParams;
  const filter: ReviewFilter = REVIEW_FILTERS.includes(sp.status as ReviewFilter) ? (sp.status as ReviewFilter) : "PENDING";
  const page = Math.max(1, Number.parseInt(typeof sp.page === "string" ? sp.page : "1", 10) || 1);
  const { rows, pageCount, pendingCount } = await listAdminReviews({ filter, page });
  const href = (p: number) => `/admin/reviews?status=${filter}&page=${p}`;

  return (
    <>
      <div className="adm-head">
        <div>
          <div className="mono muted">{pendingCount} waiting for approval</div>
          <h1 className="serif">Reviews</h1>
        </div>
      </div>

      <nav className="adm-tabs" aria-label="Review status">
        {REVIEW_FILTERS.map((f) => (
          <Link key={f} href={`/admin/reviews?status=${f}`} className={f === filter ? "on" : undefined} aria-current={f === filter ? "page" : undefined}>
            {FILTER_LABEL[f]}
            {f === "PENDING" && pendingCount ? <span className="adm-count">{pendingCount}</span> : null}
          </Link>
        ))}
      </nav>

      {rows.length === 0 ? (
        <div className="adm-card">
          <p className="serif" style={{ margin: 0, fontSize: 26 }}>
            {filter === "PENDING" ? "No reviews waiting." : "Nothing here."}
          </p>
        </div>
      ) : (
        <div className="adm-reviews">
          {rows.map((r) => (
            <article key={r.id} className="adm-card adm-review">
              <div className="adm-review-head">
                <Stars value={r.rating} />
                <span className={`pill-s ${STATUS_PILL[r.status]}`}>{FILTER_LABEL[r.status]}</span>
                {r.edited && r.status === "PENDING" ? <span className="pill-s">Edited</span> : null}
                <span className="mono muted" style={{ marginLeft: "auto" }}>
                  {adminDate.format(new Date(r.createdAt))}
                </span>
              </div>
              {r.title ? <p className="adm-review-title">{r.title}</p> : null}
              <p className="adm-review-body">{r.body}</p>
              <p className="mono muted" style={{ margin: 0 }}>
                {r.author} · {r.email}
                {r.isVerifiedPurchase ? " · verified purchase" : ""} ·{" "}
                <Link className="lnk" href={`/products/${r.product.slug}#reviews`} target="_blank">
                  {r.product.name} ↗
                </Link>
              </p>
              <ReviewModeration id={r.id} status={r.status} author={r.author} />
            </article>
          ))}
        </div>
      )}

      {pageCount > 1 ? (
        <div className="pager">
          {page > 1 ? <Link className="btn ghost sm" href={href(page - 1)}><span>Previous</span></Link> : <span />}
          <span className="mono muted">
            Page {page} of {pageCount}
          </span>
          {page < pageCount ? <Link className="btn ghost sm" href={href(page + 1)}><span>Next</span></Link> : <span />}
        </div>
      ) : null}
    </>
  );
}
