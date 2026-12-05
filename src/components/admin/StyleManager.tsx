"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type ReactNode } from "react";
import {
  deleteStyleAction,
  deleteSubcategoryAction,
  moveStyleAction,
  moveSubcategoryAction,
  saveStyleAction,
  saveSubcategoryAction,
  type AdminStyleResult,
} from "@/app/(admin)/admin/styles/actions";
import { uploadAdminImage } from "@/lib/admin/upload-image";
import { toSlug, type AdminStyleInput } from "@/schemas/admin-style.schema";
import type { AdminStyle } from "@/services/admin-style.service";
import { toast } from "@/stores";

const ERRORS: Record<string, string> = {
  required: "Required",
  too_long: "Too long",
  invalid_slug: "Lowercase letters, numbers and hyphens only",
  slug_taken: "Already used — pick another",
  invalid_image: "Image must be uploaded here",
  forbidden: "Only admins can do this.",
  signed_out: "You were signed out (10 minutes without activity). Sign in again in a new tab, then try again.",
  not_found: "This no longer exists — the page has been refreshed.",
  invalid: "Check the highlighted fields.",
};
const message = (code: string) => ERRORS[code] ?? "Something went wrong — try again.";

/** Runs a server action, shows the outcome, refreshes the list. */
function useAction() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const run = (fn: () => Promise<AdminStyleResult>, success: string, onDone?: (r: AdminStyleResult) => void) =>
    startTransition(async () => {
      const r = await fn();
      if (r.ok) toast.success(success);
      else toast.error(message(r.error));
      onDone?.(r);
      router.refresh();
    });
  return { pending, run };
}

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="adm-field">
      <span className="mono muted">{label}</span>
      {children}
      {error ? <span className="adm-err">{message(error)}</span> : null}
    </label>
  );
}

function MoveButtons({ index, count, disabled, onMove }: { index: number; count: number; disabled: boolean; onMove: (d: -1 | 1) => void }) {
  return (
    <>
      <button type="button" className="mono lnk" disabled={disabled || index === 0} onClick={() => onMove(-1)} aria-label="Move up">
        ↑
      </button>
      <button type="button" className="mono lnk" disabled={disabled || index === count - 1} onClick={() => onMove(1)} aria-label="Move down">
        ↓
      </button>
    </>
  );
}

// ---------------------------------------------------------------------------
// Style form (new + edit)
// ---------------------------------------------------------------------------

function StyleImage({ url, onChange }: { url: string | null; onChange: (url: string | null) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const upload = async (file: File) => {
    setUploading(true);
    const r = await uploadAdminImage(file);
    setUploading(false);
    if (r.ok) onChange(r.url);
    else if (r.reason === "signed_out") toast.error(ERRORS.signed_out);
    else toast.error(r.message);
  };
  return (
    <div className="adm-imgs">
      {url ? (
        <div className="adm-img">
          <Image src={url} alt="" fill sizes="72px" />
          <button type="button" aria-label="Remove image" onClick={() => onChange(null)}>
            ×
          </button>
        </div>
      ) : (
        <button type="button" className="adm-drop" onClick={() => inputRef.current?.click()} disabled={uploading}>
          {uploading ? "Uploading…" : "+ Add image"}
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void upload(file);
          e.target.value = "";
        }}
      />
    </div>
  );
}

function StyleForm({ style, onClose }: { style: AdminStyle | null; onClose: () => void }) {
  const { pending, run } = useAction();
  const [v, setV] = useState<AdminStyleInput>({
    name: style?.name ?? "",
    slug: style?.slug ?? "",
    description: style?.description ?? "",
    imageUrl: style?.imageUrl ?? null,
    isActive: style?.isActive ?? true,
  });
  // New styles suggest the URL part from the name until it's typed by hand.
  const [slugTouched, setSlugTouched] = useState(Boolean(style));
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = () =>
    run(
      () => saveStyleAction(style?.id ?? null, v),
      style ? "Style saved." : "Style added.",
      (r) => {
        if (r.ok) onClose();
        else setErrors(r.fieldErrors ?? {});
      },
    );

  return (
    <form
      className="adm-card adm-form"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <h2 className="cap">{style ? `Edit ${style.name}` : "New style"}</h2>
      <div className="adm-grid">
        <Field label="Name (e.g. Old Money)" error={errors.name}>
          <input
            className="adm-input"
            value={v.name}
            maxLength={40}
            aria-invalid={!!errors.name}
            onChange={(e) => setV((p) => ({ ...p, name: e.target.value, slug: slugTouched ? p.slug : toSlug(e.target.value) }))}
          />
        </Field>
        <Field label="URL — /products?style=…" error={errors.slug}>
          <input
            className="adm-input"
            value={v.slug}
            maxLength={60}
            aria-invalid={!!errors.slug}
            onChange={(e) => {
              setSlugTouched(true);
              setV((p) => ({ ...p, slug: e.target.value.toLowerCase() }));
            }}
          />
        </Field>
      </div>
      <Field label="Short description (optional)" error={errors.description}>
        <textarea
          className="adm-textarea"
          rows={2}
          maxLength={400}
          value={v.description ?? ""}
          onChange={(e) => setV((p) => ({ ...p, description: e.target.value }))}
        />
      </Field>
      <Field label="Image (optional — shown on the home page tile and menu)" error={errors.imageUrl}>
        <StyleImage url={v.imageUrl} onChange={(imageUrl) => setV((p) => ({ ...p, imageUrl }))} />
      </Field>
      <label className="adm-check">
        <input type="checkbox" checked={v.isActive} onChange={(e) => setV((p) => ({ ...p, isActive: e.target.checked }))} /> Show in the shop
      </label>
      <div className="adm-bar" style={{ margin: 0 }}>
        <button type="submit" className="btn sm" disabled={pending}>
          <span>{pending ? "Saving…" : style ? "Save" : "Add style"}</span>
        </button>
        <button type="button" className="btn ghost sm" onClick={onClose} disabled={pending}>
          <span>Cancel</span>
        </button>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Subcategories
// ---------------------------------------------------------------------------

type Sub = AdminStyle["subcategories"][number];

function SubcategoryRow({ styleId, sub, index, count }: { styleId: string; sub: Sub; index: number; count: number }) {
  const { pending, run } = useAction();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(sub.name);
  const [slug, setSlug] = useState(sub.slug);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = (patch: { name?: string; slug?: string; isActive?: boolean }, success: string) =>
    run(
      () => saveSubcategoryAction(styleId, sub.id, { name: sub.name, slug: sub.slug, isActive: sub.isActive, ...patch }),
      success,
      (r) => {
        if (r.ok) setEditing(false);
        else setErrors(r.fieldErrors ?? {});
      },
    );

  if (editing) {
    return (
      <li className="adm-sub">
        <input className="adm-input" value={name} maxLength={40} aria-label="Type name" aria-invalid={!!errors.name} onChange={(e) => setName(e.target.value)} />
        <input className="adm-input" value={slug} maxLength={60} aria-label="URL part" aria-invalid={!!errors.slug} onChange={(e) => setSlug(e.target.value.toLowerCase())} />
        <button type="button" className="btn sm" disabled={pending} onClick={() => save({ name, slug }, "Type saved.")}>
          <span>Save</span>
        </button>
        <button type="button" className="mono lnk" onClick={() => setEditing(false)}>
          Cancel
        </button>
        {errors.name || errors.slug ? <span className="adm-err">{message(errors.name ?? errors.slug)}</span> : null}
      </li>
    );
  }

  return (
    <li className="adm-sub">
      <span className="adm-sub-name">
        {sub.name} <span className="mono muted">/{sub.slug} · {sub.productCount} products</span>
        {!sub.isActive ? <span className="pill-s ARCHIVED" style={{ marginLeft: 8 }}>Hidden</span> : null}
      </span>
      <span className="adm-sub-actions">
        <MoveButtons index={index} count={count} disabled={pending} onMove={(d) => run(() => moveSubcategoryAction(sub.id, d), "Order saved.")} />
        <button type="button" className="mono lnk" disabled={pending} onClick={() => setEditing(true)}>
          Rename
        </button>
        <button type="button" className="mono lnk" disabled={pending} onClick={() => save({ isActive: !sub.isActive }, sub.isActive ? "Hidden from the shop." : "Shown in the shop.")}>
          {sub.isActive ? "Hide" : "Show"}
        </button>
        <button
          type="button"
          className="mono lnk adm-danger"
          disabled={pending}
          onClick={() => {
            const note = sub.productCount ? ` Its ${sub.productCount} products stay in the style, without a type.` : "";
            if (window.confirm(`Delete the type “${sub.name}”?${note}`)) run(() => deleteSubcategoryAction(sub.id), "Type deleted.");
          }}
        >
          Delete
        </button>
      </span>
    </li>
  );
}

function AddSubcategory({ styleId }: { styleId: string }) {
  const { pending, run } = useAction();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const add = () =>
    run(
      () => saveSubcategoryAction(styleId, null, { name, slug: toSlug(name), isActive: true }),
      "Type added.",
      (r) => {
        if (r.ok) {
          setName("");
          setError(null);
        } else setError(r.fieldErrors?.slug ?? r.fieldErrors?.name ?? r.error);
      },
    );
  return (
    <form
      className="adm-sub adm-sub-add"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim()) add();
      }}
    >
      <input className="adm-input" placeholder="New type, e.g. Jacket" value={name} maxLength={40} aria-label="New type name" onChange={(e) => setName(e.target.value)} />
      <button type="submit" className="btn ghost sm" disabled={pending || !name.trim()}>
        <span>Add type</span>
      </button>
      {error ? <span className="adm-err">{message(error)}</span> : null}
    </form>
  );
}

// ---------------------------------------------------------------------------
// The list
// ---------------------------------------------------------------------------

function StyleCard({ style, index, count }: { style: AdminStyle; index: number; count: number }) {
  const { pending, run } = useAction();
  const [editing, setEditing] = useState(false);

  if (editing) return <StyleForm style={style} onClose={() => setEditing(false)} />;

  return (
    <section className="adm-card adm-style">
      <div className="adm-style-head">
        <span className="adm-thumb">{style.imageUrl ? <Image src={style.imageUrl} alt="" fill sizes="44px" /> : null}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h2 className="serif" style={{ margin: 0, fontSize: 26, lineHeight: 1.1 }}>
            {style.name}
            {!style.isActive ? <span className="pill-s ARCHIVED" style={{ marginLeft: 10, verticalAlign: "middle" }}>Hidden</span> : null}
          </h2>
          <div className="mono muted">
            /products?style={style.slug} · {style.productCount} products
          </div>
          {style.description ? <p style={{ margin: "6px 0 0" }}>{style.description}</p> : null}
        </div>
        <div className="adm-sub-actions">
          <MoveButtons index={index} count={count} disabled={pending} onMove={(d) => run(() => moveStyleAction(style.id, d), "Order saved.")} />
          <button type="button" className="mono lnk" disabled={pending} onClick={() => setEditing(true)}>
            Edit
          </button>
          <button
            type="button"
            className="mono lnk"
            disabled={pending}
            onClick={() =>
              run(
                () =>
                  saveStyleAction(style.id, {
                    name: style.name,
                    slug: style.slug,
                    description: style.description,
                    imageUrl: style.imageUrl,
                    isActive: !style.isActive,
                  }),
                style.isActive ? "Hidden from the shop." : "Shown in the shop.",
              )
            }
          >
            {style.isActive ? "Hide" : "Show"}
          </button>
          <button
            type="button"
            className="mono lnk adm-danger"
            disabled={pending}
            onClick={() => {
              const note = style.productCount ? ` Its ${style.productCount} products stay in the store, without a style.` : "";
              if (window.confirm(`Delete “${style.name}” and its types?${note} This can't be undone.`)) {
                run(() => deleteStyleAction(style.id), "Style deleted.");
              }
            }}
          >
            Delete
          </button>
        </div>
      </div>

      <div className="mono muted" style={{ marginTop: 18 }}>
        Product types in {style.name}
      </div>
      <ul className="adm-subs">
        {style.subcategories.map((sub, i) => (
          <SubcategoryRow key={sub.id} styleId={style.id} sub={sub} index={i} count={style.subcategories.length} />
        ))}
        <li>
          <AddSubcategory styleId={style.id} />
        </li>
      </ul>
    </section>
  );
}

export function StyleManager({ styles }: { styles: AdminStyle[] }) {
  const [adding, setAdding] = useState(styles.length === 0);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      {adding ? (
        <StyleForm style={null} onClose={() => setAdding(false)} />
      ) : (
        <div>
          <button type="button" className="btn sm" onClick={() => setAdding(true)}>
            <span>+ New style</span>
          </button>
        </div>
      )}
      {styles.length === 0 && !adding ? (
        <div className="adm-card">
          <p className="serif" style={{ margin: 0, fontSize: 26 }}>
            No styles yet.
          </p>
        </div>
      ) : null}
      {styles.map((s, i) => (
        <StyleCard key={s.id} style={s} index={i} count={styles.length} />
      ))}
    </div>
  );
}
