"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import {
  changePasswordAction,
  deleteAddressAction,
  saveAddressAction,
  setDefaultAddressAction,
  submitReviewAction,
  updateProfileAction,
  type AccountResult,
} from "@/app/(shop)/account/actions";
import { ACCOUNT_COPY, AIMAGS, AUTH_COPY, CHECKOUT_COPY, UB_DISTRICTS, ULAANBAATAR, accountError } from "@/config";
import { cn } from "@/lib/utils";
import { toast } from "@/stores";
import type { ReviewableProduct } from "@/services/account.service";
import type { SavedAddress } from "@/services/address.service";
import { useStorefront } from "@/components/storefront/StorefrontProvider";

function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <label className="fld">
      <span className="mono muted">{label}</span>
      {children}
      {error ? <span className="mono err">{error}</span> : hint ? <span className="mono muted">{hint}</span> : null}
    </label>
  );
}

/** Runs an action, shows a toast, refreshes server data on success. */
function useAccountAction() {
  const { t, locale } = useStorefront();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const run = (action: () => Promise<AccountResult>, successMessage: string, onDone?: () => void) =>
    startTransition(async () => {
      const result = await action();
      if (result.ok) {
        setErrors({});
        toast.success(successMessage);
        onDone?.();
        router.refresh();
        return;
      }
      setErrors(result.fieldErrors ?? {});
      toast.error(accountError(result.error, locale) ?? t(ACCOUNT_COPY.errors.server_error));
    });
  const err = (key: string) => accountError(errors[key], locale);
  return { run, pending, err, t };
}

// ---------------------------------------------------------------------------
// Profile & password
// ---------------------------------------------------------------------------

export function ProfileForm({ initial }: { initial: { name: string; email: string; phone: string; locale: "mn" | "en" } }) {
  const { run, pending, err, t } = useAccountAction();
  const [name, setName] = useState(initial.name);
  const [phone, setPhone] = useState(initial.phone);
  const [locale, setLocale] = useState(initial.locale);

  return (
    <form
      className="co-card auth-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        run(() => updateProfileAction({ name, phone, locale }), t(ACCOUNT_COPY.saved));
      }}
    >
      <h2 className="cap" style={{ margin: 0 }}>
        {t(ACCOUNT_COPY.profileTitle)}
      </h2>
      <Field label={t(ACCOUNT_COPY.name)} error={err("name")}>
        <input className="fin" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
      </Field>
      <Field label={t(ACCOUNT_COPY.email)} hint={t(ACCOUNT_COPY.emailNote)}>
        <input className="fin" value={initial.email} disabled />
      </Field>
      <Field label={t(ACCOUNT_COPY.phone)} error={err("phone")}>
        <input className="fin" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" />
      </Field>
      <Field label={t(ACCOUNT_COPY.language)}>
        <select className="fin" value={locale} onChange={(e) => setLocale(e.target.value as "mn" | "en")}>
          <option value="mn">Монгол</option>
          <option value="en">English</option>
        </select>
      </Field>
      <button type="submit" className="btn block" disabled={pending}>
        <span>{pending ? t(ACCOUNT_COPY.saving) : t(ACCOUNT_COPY.save)}</span>
      </button>
    </form>
  );
}

export function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const { run, pending, err, t } = useAccountAction();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");

  return (
    <form
      className="co-card auth-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () => changePasswordAction({ currentPassword: current, password: next, confirmPassword: confirm }),
          t(ACCOUNT_COPY.passwordChanged),
          () => {
            setCurrent("");
            setNext("");
            setConfirm("");
          },
        );
      }}
    >
      <h2 className="cap" style={{ margin: 0 }}>
        {t(hasPassword ? ACCOUNT_COPY.passwordTitle : ACCOUNT_COPY.setPasswordTitle)}
      </h2>
      {!hasPassword ? <p className="mono muted" style={{ margin: 0 }}>{t(ACCOUNT_COPY.setPasswordNote)}</p> : null}
      {hasPassword ? (
        <Field label={t(ACCOUNT_COPY.currentPassword)} error={err("currentPassword")}>
          <input className="fin" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" />
        </Field>
      ) : null}
      <Field label={t(ACCOUNT_COPY.newPassword)} error={err("password")} hint={t(AUTH_COPY.passwordHint)}>
        <input className="fin" type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" />
      </Field>
      <Field label={t(ACCOUNT_COPY.confirmPassword)} error={err("confirmPassword")}>
        <input className="fin" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
      </Field>
      <button type="submit" className="btn ghost block" disabled={pending}>
        <span>{pending ? t(ACCOUNT_COPY.saving) : t(ACCOUNT_COPY.changePassword)}</span>
      </button>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Address book
// ---------------------------------------------------------------------------

type Draft = Omit<SavedAddress, "id"> & { isDefault: boolean };

const blankDraft = (): Draft => ({
  recipientName: "",
  phone: "",
  area: "ulaanbaatar",
  city: ULAANBAATAR,
  district: "",
  khoroo: "",
  line1: "",
  line2: "",
  notes: "",
  isDefault: false,
});

function AddressForm({ initial, id, onClose }: { initial: Draft; id?: string; onClose: () => void }) {
  const { run, pending, err, t } = useAccountAction();
  const [d, setD] = useState(initial);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((prev) => ({ ...prev, [k]: v }));

  return (
    <form
      className="co-card auth-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        run(() => saveAddressAction(d, id), t(ACCOUNT_COPY.saved), onClose);
      }}
    >
      <h2 className="cap" style={{ margin: 0 }}>
        {t(id ? ACCOUNT_COPY.editAddress : ACCOUNT_COPY.addAddress)}
      </h2>
      <div className="co-grid">
        <Field label={t(ACCOUNT_COPY.recipient)} error={err("recipientName")}>
          <input className="fin" value={d.recipientName} onChange={(e) => set("recipientName", e.target.value)} autoComplete="name" />
        </Field>
        <Field label={t(ACCOUNT_COPY.phone)} error={err("phone")}>
          <input className="fin" type="tel" value={d.phone} onChange={(e) => set("phone", e.target.value)} autoComplete="tel" />
        </Field>
        <Field label={t(CHECKOUT_COPY.aimag)}>
          <select
            className="fin"
            value={d.area === "ulaanbaatar" ? ULAANBAATAR : d.city}
            onChange={(e) => {
              const ub = e.target.value === ULAANBAATAR;
              setD((prev) => ({ ...prev, area: ub ? "ulaanbaatar" : "countryside", city: e.target.value, district: "" }));
            }}
          >
            <option value={ULAANBAATAR}>{t(CHECKOUT_COPY.inUb)}</option>
            {AIMAGS.map((a) => (
              <option key={a.mn} value={a.mn}>
                {t(a)}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t(d.area === "ulaanbaatar" ? CHECKOUT_COPY.district : CHECKOUT_COPY.sum)} error={err("district")}>
          {d.area === "ulaanbaatar" ? (
            <select className="fin" value={d.district} onChange={(e) => set("district", e.target.value)}>
              <option value="">{t(CHECKOUT_COPY.choose)}</option>
              {UB_DISTRICTS.map((x) => (
                <option key={x.mn} value={x.mn}>
                  {t(x)}
                </option>
              ))}
            </select>
          ) : (
            <input className="fin" value={d.district} onChange={(e) => set("district", e.target.value)} />
          )}
        </Field>
        <Field label={t(CHECKOUT_COPY.khoroo)}>
          <input className="fin" value={d.khoroo} onChange={(e) => set("khoroo", e.target.value)} />
        </Field>
        <Field label={t(CHECKOUT_COPY.line1)} error={err("line1")}>
          <input className="fin" value={d.line1} onChange={(e) => set("line1", e.target.value)} autoComplete="address-line1" />
        </Field>
        <Field label={t(CHECKOUT_COPY.line2)}>
          <input className="fin" value={d.line2} onChange={(e) => set("line2", e.target.value)} autoComplete="address-line2" />
        </Field>
        <Field label={t(CHECKOUT_COPY.notes)}>
          <input className="fin" value={d.notes} onChange={(e) => set("notes", e.target.value)} />
        </Field>
      </div>
      <label className="chk">
        <input type="checkbox" checked={d.isDefault} onChange={(e) => set("isDefault", e.target.checked)} />
        <span className="box" />
        <span>{t(ACCOUNT_COPY.makeDefault)}</span>
      </label>
      <div style={{ display: "flex", gap: 8 }}>
        <button type="submit" className="btn" disabled={pending}>
          <span>{pending ? t(ACCOUNT_COPY.saving) : t(ACCOUNT_COPY.save)}</span>
        </button>
        <button type="button" className="btn ghost" onClick={onClose}>
          <span>{t(ACCOUNT_COPY.cancel)}</span>
        </button>
      </div>
    </form>
  );
}

export function AddressBook({ addresses, defaultId }: { addresses: SavedAddress[]; defaultId: string | null }) {
  const { run, pending, t } = useAccountAction();
  const [editing, setEditing] = useState<string | "new" | null>(null);

  return (
    <div style={{ display: "grid", gap: 16 }}>
      {editing === "new" ? <AddressForm initial={blankDraft()} onClose={() => setEditing(null)} /> : null}
      {addresses.length === 0 && editing !== "new" ? <p className="mono muted">{t(ACCOUNT_COPY.noAddresses)}</p> : null}
      <div className="acc-addresses">
        {addresses.map((a) =>
          editing === a.id ? (
            <AddressForm key={a.id} id={a.id} initial={{ ...a, isDefault: a.id === defaultId }} onClose={() => setEditing(null)} />
          ) : (
            <div key={a.id} className={cn("co-card acc-address", a.id === defaultId && "on")}>
              {a.id === defaultId ? <span className="pill-s ACTIVE">{t(ACCOUNT_COPY.defaultBadge)}</span> : null}
              <p style={{ margin: 0, fontWeight: 600 }}>{a.recipientName}</p>
              <p className="mono muted" style={{ margin: 0 }}>
                {a.phone}
              </p>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5 }}>
                {[a.city, a.district, a.khoroo && `${a.khoroo}-р хороо`, a.line1, a.line2].filter(Boolean).join(", ")}
              </p>
              <div style={{ display: "flex", gap: 14, marginTop: 6 }}>
                <button type="button" className="mono lnk" onClick={() => setEditing(a.id)}>
                  {t(ACCOUNT_COPY.edit)}
                </button>
                {a.id !== defaultId ? (
                  <button type="button" className="mono lnk" disabled={pending} onClick={() => run(() => setDefaultAddressAction(a.id), t(ACCOUNT_COPY.saved))}>
                    {t(ACCOUNT_COPY.setDefault)}
                  </button>
                ) : null}
                <button
                  type="button"
                  className="mono lnk err"
                  disabled={pending}
                  onClick={() => {
                    if (window.confirm(t(ACCOUNT_COPY.confirmDelete))) run(() => deleteAddressAction(a.id), t(ACCOUNT_COPY.saved));
                  }}
                >
                  {t(ACCOUNT_COPY.delete)}
                </button>
              </div>
            </div>
          ),
        )}
      </div>
      {editing === null && addresses.length < 10 ? (
        <button type="button" className="btn ghost" style={{ justifySelf: "start" }} onClick={() => setEditing("new")}>
          <span>+ {t(ACCOUNT_COPY.addAddress)}</span>
        </button>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Reviews
// ---------------------------------------------------------------------------

function StarInput({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  return (
    <div className="star-input" role="radiogroup" aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n}`} className={cn(n <= value && "on")} onClick={() => onChange(n)}>
          ★
        </button>
      ))}
    </div>
  );
}

function ReviewForm({ item }: { item: ReviewableProduct }) {
  const { run, pending, err, t } = useAccountAction();
  const [rating, setRating] = useState(item.review?.rating ?? 0);
  const [title, setTitle] = useState(item.review?.title ?? "");
  const [body, setBody] = useState(item.review?.body ?? "");

  return (
    <form
      className="auth-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        run(() => submitReviewAction({ productId: item.productId, rating, title, body }), t(ACCOUNT_COPY.reviewSent));
      }}
    >
      <Field label={t(ACCOUNT_COPY.rating)} error={err("rating")}>
        <StarInput value={rating} onChange={setRating} label={t(ACCOUNT_COPY.rating)} />
      </Field>
      <Field label={t(ACCOUNT_COPY.reviewTitle)} error={err("title")}>
        <input className="fin" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} />
      </Field>
      <Field label={t(ACCOUNT_COPY.reviewBody)} error={err("body")}>
        <textarea className="fin" rows={4} value={body} onChange={(e) => setBody(e.target.value)} maxLength={2000} style={{ height: "auto", paddingTop: 10 }} />
      </Field>
      <button type="submit" className="btn" disabled={pending} style={{ justifySelf: "start" }}>
        <span>{pending ? t(ACCOUNT_COPY.saving) : t(item.review ? ACCOUNT_COPY.updateReview : ACCOUNT_COPY.submitReview)}</span>
      </button>
    </form>
  );
}

export function ReviewList({ items }: { items: ReviewableProduct[] }) {
  const { t } = useStorefront();
  if (items.length === 0) return <p className="mono muted">{t(ACCOUNT_COPY.noReviewable)}</p>;
  return (
    <div style={{ display: "grid", gap: 16 }}>
      {items.map((item) => (
        <div key={item.productId} className="co-card acc-review">
          <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
            <span className="bth" style={{ flexBasis: 56, height: 68 }}>
              {item.imageUrl ? <Image src={item.imageUrl} alt="" fill sizes="56px" unoptimized /> : null}
            </span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <Link className="cn" href={`/products/${item.slug}`} style={{ display: "block" }}>
                {t(item.name)}
              </Link>
              <span className="mono muted">
                {t(ACCOUNT_COPY.fromOrder)} {item.orderNumber}
              </span>
            </span>
            {item.review ? (
              <span className={`pill-s ${item.review.status === "APPROVED" ? "ACTIVE" : item.review.status === "REJECTED" ? "ARCHIVED" : "DRAFT"}`}>
                {t(ACCOUNT_COPY.reviewStatus[item.review.status])}
              </span>
            ) : null}
          </div>
          <ReviewForm item={item} />
        </div>
      ))}
    </div>
  );
}
