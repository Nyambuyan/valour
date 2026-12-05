"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { deleteProductAction, saveProductAction } from "@/app/(admin)/admin/products/actions";
import { shrinkForUpload } from "@/lib/images/shrink";
import { cn } from "@/lib/utils";
import { adminProductSchema, type AdminProductInput } from "@/schemas/admin-product.schema";
import type { AdminProductOptions } from "@/services/admin-product.service";
import { toast } from "@/stores";
import type { ApiResponse } from "@/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Fired when an upload or save finds the admin signed out (e.g. 10 idle minutes). */
const SIGNED_OUT_EVENT = "valour:admin-signed-out";

const ERRORS: Record<string, string> = {
  required: "Required",
  too_long: "Too long",
  invalid_slug: "Lowercase letters, numbers and hyphens only",
  invalid_style_code: "Uppercase letters, numbers and hyphens only (e.g. VLR-G05-FW26)",
  invalid_key: "Lowercase letters, numbers and hyphens only",
  invalid_hex: "Use a hex colour like #2E3135",
  invalid_size: "Letters, numbers, spaces, . / - only",
  whole_number: "Whole number",
  min_zero: "Can't be negative",
  too_large: "Too large",
  image_required: "Add at least one image",
  too_many_images: "8 images max",
  size_required: "Add at least one size",
  color_required: "Add at least one colour",
  duplicate_size: "Sizes must be unique",
  duplicate_color: "Colour keys must be unique",
  compare_at_not_higher: "Must be higher than the price",
  slug_taken: "Another product uses this URL",
  style_code_taken: "Another product uses this style code",
  invalid_image: "Image must be uploaded here",
};

const SIZE_PRESETS: { label: string; sizes: string[] }[] = [
  { label: "S–XL", sizes: ["S", "M", "L", "XL"] },
  { label: "XS–L", sizes: ["XS", "S", "M", "L"] },
  { label: "XS–XL", sizes: ["XS", "S", "M", "L", "XL"] },
  { label: "One size", sizes: ["One size"] },
  { label: "EU 39–44", sizes: ["39", "40", "41", "42", "43", "44"] },
];

const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

type ColorDraft = AdminProductInput["colors"][number] & { uid: string };

function emptyProduct(): AdminProductInput {
  return {
    nameEn: "",
    nameMn: "",
    descriptionEn: "",
    descriptionMn: "",
    slug: "",
    styleCode: "",
    priceMnt: 0,
    compareAtPriceMnt: null,
    status: "DRAFT",
    availability: "READY_STOCK",
    gender: "UNISEX",
    isNew: true,
    isFeatured: false,
    categoryId: "",
    collectionId: null,
    dropId: null,
    tagIds: [],
    specs: [],
    sizes: ["S", "M", "L", "XL"],
    colors: [],
    variants: [],
  };
}

let uidCounter = 0;
const uid = () => `c${++uidCounter}`;

function Field({ label, error, children, full }: { label: string; error?: string; children: ReactNode; full?: boolean }) {
  return (
    <label className={cn("adm-field", full && "full")}>
      <span className="mono">{label}</span>
      {children}
      {error ? <span className="adm-err">{ERRORS[error] ?? error}</span> : null}
    </label>
  );
}

// ---------------------------------------------------------------------------
// Image uploader for one colour
// ---------------------------------------------------------------------------

function ColorImages({ images, onChange, error }: { images: string[]; onChange: (next: string[]) => void; error?: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);
  const [over, setOver] = useState(false);

  const upload = async (files: FileList | File[]) => {
    const list = [...files].slice(0, Math.max(0, 8 - images.length));
    if (!list.length) return;
    setUploading((n) => n + list.length);
    const urls: string[] = [];
    for (const original of list) {
      const file = original;
      try {
        const body = new FormData();
        body.set("file", await shrinkForUpload(original));
        const res = await fetch("/api/admin/uploads", { method: "POST", body });
        if (res.status === 401 || res.status === 403) {
          // Signed out while the form was open: say so once, keep the form as it is.
          window.dispatchEvent(new Event(SIGNED_OUT_EVENT));
          break;
        }
        if (res.status === 413) {
          toast.error(`${file.name}: too large to upload — try a smaller photo`);
          continue;
        }
        const json = (await res.json()) as ApiResponse<{ url: string }>;
        if (json.success) urls.push(json.data.url);
        else
          toast.error(
            json.error.message === "unsupported_type"
              ? `${file.name}: use JPG, PNG, WebP or AVIF`
              : json.error.message === "file_too_large"
                ? `${file.name}: larger than 8 MB`
                : `${file.name}: ${json.error.message}`,
          );
      } catch {
        toast.error(`${file.name}: upload failed`);
      } finally {
        setUploading((n) => n - 1);
      }
    }
    // Anything not uploaded (after a sign-out) is no longer "uploading".
    setUploading(0);
    if (urls.length) onChange([...images, ...urls]);
  };

  return (
    <div className="adm-imgs">
      {images.map((url, i) => (
        <div className="adm-img" key={url}>
          <Image src={url} alt="" fill sizes="72px" />
          {i === 0 ? (
            <span className="pill-s lead">Lead</span>
          ) : (
            <span
              role="button"
              tabIndex={0}
              className="pill-s lead"
              style={{ cursor: "pointer", background: "#fff" }}
              onClick={() => onChange([url, ...images.filter((u) => u !== url)])}
              onKeyDown={(e) => e.key === "Enter" && onChange([url, ...images.filter((u) => u !== url)])}
            >
              Make lead
            </span>
          )}
          <button type="button" aria-label="Remove image" onClick={() => onChange(images.filter((u) => u !== url))}>
            ×
          </button>
        </div>
      ))}
      {images.length < 8 ? (
        <button
          type="button"
          className={cn("adm-drop", over && "over")}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            void upload(e.dataTransfer.files);
          }}
        >
          {uploading ? `Uploading ${uploading}…` : "+ Add images"}
        </button>
      ) : null}
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files) void upload(e.target.files);
          e.target.value = "";
        }}
      />
      {error ? <span className="adm-err">{ERRORS[error] ?? error}</span> : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Editor
// ---------------------------------------------------------------------------

export function ProductEditor({ initial, options }: { initial: AdminProductInput | null; options: AdminProductOptions }) {
  const router = useRouter();
  const isNew = !initial?.id;
  const [p, setP] = useState<AdminProductInput>(() => initial ?? emptyProduct());
  const [colors, setColors] = useState<ColorDraft[]>(() => (initial?.colors ?? []).map((c) => ({ ...c, uid: uid() })));
  const [stock, setStock] = useState<Record<string, { stock: number; priceMnt: number | null }>>(() =>
    Object.fromEntries((initial?.variants ?? []).map((v) => [`${v.colorKey}|${v.size}`, { stock: v.stock, priceMnt: v.priceMnt }])),
  );
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [newSize, setNewSize] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();
  const [dirty, setDirty] = useState(false);
  const [signedOut, setSignedOut] = useState(false);

  useEffect(() => {
    const onSignedOut = () => setSignedOut(true);
    window.addEventListener(SIGNED_OUT_EVENT, onSignedOut);
    return () => window.removeEventListener(SIGNED_OUT_EVENT, onSignedOut);
  }, []);

  const set = <K extends keyof AdminProductInput>(key: K, value: AdminProductInput[K]) => {
    setP((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  };
  const err = (path: string) => errors[path];

  const updateColor = (i: number, patch: Partial<ColorDraft>) => {
    setColors((prev) => prev.map((c, idx) => (idx === i ? { ...c, ...patch } : c)));
    setDirty(true);
  };

  /** Renaming a colour key carries its stock row along. */
  const renameColorKey = (i: number, nextKey: string) => {
    const prevKey = colors[i]?.key ?? "";
    setStock((prev) => {
      const out: typeof prev = {};
      for (const [k, v] of Object.entries(prev)) {
        const [ck, size] = k.split("|");
        out[ck === prevKey ? `${nextKey}|${size}` : k] = v;
      }
      return out;
    });
    updateColor(i, { key: nextKey });
  };

  const buildPayload = (): AdminProductInput => ({
    ...p,
    colors: colors.map((c) => ({ id: c.id, key: c.key, nameEn: c.nameEn, nameMn: c.nameMn, hex: c.hex, images: c.images })),
    variants: colors.flatMap((c) =>
      p.sizes.map((size) => ({
        colorKey: c.key,
        size,
        stock: stock[`${c.key}|${size}`]?.stock ?? 0,
        priceMnt: stock[`${c.key}|${size}`]?.priceMnt ?? null,
      })),
    ),
  });

  const save = () => {
    const payload = buildPayload();
    const check = adminProductSchema.safeParse(payload);
    if (!check.success) {
      const next: Record<string, string> = {};
      for (const issue of check.error.issues) next[issue.path.join(".") || "form"] ??= issue.message;
      setErrors(next);
      toast.error("Fix the highlighted fields");
      return;
    }
    setErrors({});
    startTransition(async () => {
      const result = await saveProductAction(check.data);
      if (!result.ok && result.error === "signed_out") {
        window.dispatchEvent(new Event(SIGNED_OUT_EVENT));
        return;
      }
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        toast.error(
          result.error.startsWith("color_has_orders")
            ? "That colour has orders — archive the product instead of removing it"
            : result.error === "validation"
              ? "Fix the highlighted fields"
              : (ERRORS[result.error] ?? "Couldn’t save — try again"),
        );
        return;
      }
      setDirty(false);
      toast.success(isNew ? "Product created" : "Saved", {
        action: p.status === "ACTIVE" ? { label: "View", onClick: () => window.open(`/products/${result.slug}`, "_blank") } : undefined,
      });
      if (isNew) router.replace(`/admin/products/${result.id}`);
      else router.refresh();
    });
  };

  const remove = () => {
    if (!initial?.id) return;
    if (!window.confirm("Delete this product? If it has orders it will be archived instead.")) return;
    startTransition(async () => {
      const result = await deleteProductAction(initial.id!);
      if (!result.ok && result.error === "signed_out") {
        window.dispatchEvent(new Event(SIGNED_OUT_EVENT));
        return;
      }
      if (!result.ok) {
        toast.error("Couldn’t delete — try again");
        return;
      }
      toast.info(result.result === "deleted" ? "Product deleted" : "Product has orders — archived instead");
      router.replace("/admin/products");
    });
  };

  const addSize = (raw: string) => {
    const size = raw.trim();
    if (!size || p.sizes.some((s) => s.toUpperCase() === size.toUpperCase())) return;
    set("sizes", [...p.sizes, size]);
    setNewSize("");
  };

  const totalStock = colors.reduce((sum, c) => sum + p.sizes.reduce((s, size) => s + (stock[`${c.key}|${size}`]?.stock ?? 0), 0), 0);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      noValidate
    >
      <div className="adm-head">
        <div>
          <Link className="mono lnk" href="/admin/products">
            ← Products
          </Link>
          <h1 className="serif">{isNew ? "New product" : p.nameEn || "Untitled"}</h1>
        </div>
      </div>

      {signedOut ? (
        <div className="notice bad adm-signedout" role="alert">
          <span>
            You were signed out (10 minutes without activity, or signed out on another device). Nothing on this page is lost — sign in again in a new
            tab, come back here, and try again.
          </span>
          <span style={{ display: "flex", gap: 10 }}>
            <a className="btn sm" href="/login?callbackUrl=/admin" target="_blank" rel="noopener">
              <span>Sign in (new tab)</span>
            </a>
            <button type="button" className="btn ghost sm" onClick={() => setSignedOut(false)}>
              <span>I&rsquo;ve signed in</span>
            </button>
          </span>
        </div>
      ) : null}

      <div className="adm-form">
        <div>
          {/* Basics */}
          <section className="adm-card">
            <h2 className="cap">Basics</h2>
            <div className="adm-grid">
              <Field label="Name (English)" error={err("nameEn")}>
                <input
                  className="adm-input"
                  value={p.nameEn}
                  aria-invalid={!!err("nameEn")}
                  onChange={(e) => {
                    set("nameEn", e.target.value);
                    if (!slugTouched) set("slug", slugify(e.target.value));
                  }}
                />
              </Field>
              <Field label="Name (Mongolian)" error={err("nameMn")}>
                <input className="adm-input" value={p.nameMn} aria-invalid={!!err("nameMn")} onChange={(e) => set("nameMn", e.target.value)} />
              </Field>
              <Field label="Description (English)" error={err("descriptionEn")}>
                <textarea className="adm-textarea" value={p.descriptionEn} aria-invalid={!!err("descriptionEn")} onChange={(e) => set("descriptionEn", e.target.value)} />
              </Field>
              <Field label="Description (Mongolian)" error={err("descriptionMn")}>
                <textarea className="adm-textarea" value={p.descriptionMn} aria-invalid={!!err("descriptionMn")} onChange={(e) => set("descriptionMn", e.target.value)} />
              </Field>
              <Field label="URL — /products/…" error={err("slug")}>
                <input
                  className="adm-input mono"
                  value={p.slug}
                  aria-invalid={!!err("slug")}
                  onChange={(e) => {
                    setSlugTouched(true);
                    set("slug", slugify(e.target.value));
                  }}
                />
              </Field>
              <Field label="Style code" error={err("styleCode")}>
                <input
                  className="adm-input mono"
                  value={p.styleCode}
                  placeholder="VLR-G05-FW26"
                  aria-invalid={!!err("styleCode")}
                  onChange={(e) => set("styleCode", e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ""))}
                />
              </Field>
            </div>
          </section>

          {/* Colours & images */}
          <section className="adm-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <h2 className="cap">Colours & images</h2>
              {err("colors") ? <span className="adm-err">{ERRORS[err("colors")!] ?? err("colors")}</span> : null}
            </div>
            <div className="adm-colors">
              {colors.map((c, i) => (
                <div className="adm-color" key={c.uid}>
                  <label className="adm-field">
                    <span className="mono">Hex</span>
                    <input type="color" value={c.hex} onChange={(e) => updateColor(i, { hex: e.target.value.toUpperCase() })} aria-label="Swatch colour" />
                  </label>
                  <Field label="Name (EN)" error={err(`colors.${i}.nameEn`)}>
                    <input
                      className="adm-input"
                      value={c.nameEn}
                      onChange={(e) => {
                        const wasAuto = c.key === slugify(c.nameEn);
                        updateColor(i, { nameEn: e.target.value });
                        if (wasAuto) renameColorKey(i, slugify(e.target.value));
                      }}
                    />
                  </Field>
                  <Field label="Name (MN)" error={err(`colors.${i}.nameMn`)}>
                    <input className="adm-input" value={c.nameMn} onChange={(e) => updateColor(i, { nameMn: e.target.value })} />
                  </Field>
                  <Field label="Key (SKU part)" error={err(`colors.${i}.key`)}>
                    <input className="adm-input mono" value={c.key} onChange={(e) => renameColorKey(i, slugify(e.target.value))} />
                  </Field>
                  <button
                    type="button"
                    className="mono lnk"
                    style={{ marginBottom: 12 }}
                    onClick={() => {
                      setColors((prev) => prev.filter((_, idx) => idx !== i));
                      setDirty(true);
                    }}
                  >
                    Remove
                  </button>
                  <ColorImages images={c.images} error={err(`colors.${i}.images`)} onChange={(images) => updateColor(i, { images })} />
                </div>
              ))}
              <button
                type="button"
                className="btn ghost sm"
                style={{ alignSelf: "flex-start" }}
                onClick={() => {
                  setColors((prev) => [...prev, { uid: uid(), key: "", nameEn: "", nameMn: "", hex: "#1C1C1C", images: [] }]);
                  setDirty(true);
                }}
              >
                <span>+ Add colour</span>
              </button>
            </div>
          </section>

          {/* Sizes & stock */}
          <section className="adm-card">
            <h2 className="cap">Sizes & stock</h2>
            <div className="adm-sizes">
              {p.sizes.map((s) => (
                <span key={s} className="chip">
                  {s}
                  <button type="button" aria-label={`Remove size ${s}`} onClick={() => set("sizes", p.sizes.filter((x) => x !== s))}>
                    ×
                  </button>
                </span>
              ))}
              <input
                className="adm-input"
                style={{ width: 110, height: 34 }}
                value={newSize}
                placeholder="Add size"
                onChange={(e) => setNewSize(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addSize(newSize);
                  }
                }}
                aria-label="New size"
              />
              <span className="mono muted" style={{ marginLeft: 8 }}>
                Presets:
              </span>
              {SIZE_PRESETS.map((preset) => (
                <button key={preset.label} type="button" className="chip" onClick={() => set("sizes", preset.sizes)}>
                  {preset.label}
                </button>
              ))}
            </div>
            {err("sizes") ? <p className="adm-err">{ERRORS[err("sizes")!] ?? err("sizes")}</p> : null}

            {colors.length && p.sizes.length ? (
              <div style={{ overflowX: "auto", marginTop: 18 }}>
                <table className="adm-stock">
                  <thead>
                    <tr>
                      <th className="mono muted">Stock</th>
                      {p.sizes.map((s) => (
                        <th key={s} className="mono">
                          {s}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {colors.map((c) => (
                      <tr key={c.uid}>
                        <td>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                            <span style={{ width: 14, height: 14, borderRadius: "50%", background: c.hex, boxShadow: "inset 0 0 0 1px rgba(14,14,14,.2)" }} />
                            {c.nameEn || <span className="muted">Unnamed</span>}
                          </span>
                        </td>
                        {p.sizes.map((size) => {
                          const k = `${c.key}|${size}`;
                          return (
                            <td key={size}>
                              <input
                                className="adm-input tabular-price"
                                type="number"
                                min={0}
                                inputMode="numeric"
                                aria-label={`${c.nameEn} ${size} stock`}
                                value={stock[k]?.stock ?? 0}
                                onChange={(e) => {
                                  const n = Math.max(0, Math.trunc(Number(e.target.value) || 0));
                                  setStock((prev) => ({ ...prev, [k]: { stock: n, priceMnt: prev[k]?.priceMnt ?? null } }));
                                  setDirty(true);
                                }}
                              />
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="mono muted" style={{ margin: "10px 0 0" }}>
                  Total {totalStock} units · changes are recorded in the inventory log
                </p>
              </div>
            ) : (
              <p className="mono muted" style={{ marginTop: 16 }}>
                Add a colour and a size to enter stock.
              </p>
            )}
          </section>

          {/* Specs */}
          <section className="adm-card">
            <h2 className="cap">Details shown on the product page</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {p.specs.map((s, i) => (
                <div key={i} className="adm-grid" style={{ gridTemplateColumns: "repeat(4, minmax(0, 1fr)) auto", alignItems: "end" }}>
                  {(["labelEn", "labelMn", "valueEn", "valueMn"] as const).map((k) => (
                    <Field key={k} label={{ labelEn: "Label EN", labelMn: "Label MN", valueEn: "Value EN", valueMn: "Value MN" }[k]} error={err(`specs.${i}.${k}`)}>
                      <input
                        className="adm-input"
                        value={s[k]}
                        onChange={(e) => set("specs", p.specs.map((row, idx) => (idx === i ? { ...row, [k]: e.target.value } : row)))}
                      />
                    </Field>
                  ))}
                  <button type="button" className="mono lnk" style={{ marginBottom: 12 }} onClick={() => set("specs", p.specs.filter((_, idx) => idx !== i))}>
                    Remove
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="btn ghost sm"
                style={{ alignSelf: "flex-start" }}
                onClick={() => set("specs", [...p.specs, { labelEn: "", labelMn: "", valueEn: "", valueMn: "" }])}
              >
                <span>+ Add detail</span>
              </button>
            </div>
          </section>
        </div>

        {/* Sidebar */}
        <div className="adm-sticky">
          <section className="adm-card">
            <h2 className="cap">Publish</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <Field label="Status">
                <select className="adm-select" value={p.status} onChange={(e) => set("status", e.target.value as AdminProductInput["status"])}>
                  <option value="DRAFT">Draft — hidden</option>
                  <option value="ACTIVE">Active — on the store</option>
                  <option value="ARCHIVED">Archived — hidden</option>
                </select>
              </Field>
              <button type="submit" className="btn block" disabled={pending}>
                <span>{pending ? "Saving…" : isNew ? "Create product" : "Save changes"}</span>
              </button>
              {dirty ? <span className="mono muted">Unsaved changes</span> : null}
              {!isNew ? (
                <button type="button" className="mono lnk err" style={{ width: "fit-content" }} onClick={remove} disabled={pending}>
                  Delete product
                </button>
              ) : null}
            </div>
          </section>

          <section className="adm-card">
            <h2 className="cap">Price</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <Field label="Price (₮)" error={err("priceMnt")}>
                <input
                  className="adm-input tabular-price"
                  type="number"
                  min={0}
                  step={1000}
                  value={p.priceMnt || ""}
                  aria-invalid={!!err("priceMnt")}
                  onChange={(e) => set("priceMnt", Math.max(0, Math.trunc(Number(e.target.value) || 0)))}
                />
              </Field>
              <Field label="Compare-at price (₮, optional)" error={err("compareAtPriceMnt")}>
                <input
                  className="adm-input tabular-price"
                  type="number"
                  min={0}
                  step={1000}
                  value={p.compareAtPriceMnt ?? ""}
                  aria-invalid={!!err("compareAtPriceMnt")}
                  onChange={(e) => set("compareAtPriceMnt", e.target.value ? Math.trunc(Number(e.target.value)) : null)}
                />
              </Field>
              <Field label="Availability">
                <select className="adm-select" value={p.availability} onChange={(e) => set("availability", e.target.value as AdminProductInput["availability"])}>
                  <option value="READY_STOCK">Ready stock</option>
                  <option value="PRE_ORDER">Pre-order</option>
                </select>
              </Field>
            </div>
          </section>

          <section className="adm-card">
            <h2 className="cap">Organise</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <Field label="Category" error={err("categoryId")}>
                <select className="adm-select" value={p.categoryId} aria-invalid={!!err("categoryId")} onChange={(e) => set("categoryId", e.target.value)}>
                  <option value="">Choose…</option>
                  {options.categories.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Wardrobe">
                <select className="adm-select" value={p.collectionId ?? ""} onChange={(e) => set("collectionId", e.target.value || null)}>
                  <option value="">None</option>
                  {options.collections.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Drop">
                <select className="adm-select" value={p.dropId ?? ""} onChange={(e) => set("dropId", e.target.value || null)}>
                  <option value="">None</option>
                  {options.drops.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Cut for">
                <select className="adm-select" value={p.gender} onChange={(e) => set("gender", e.target.value as AdminProductInput["gender"])}>
                  <option value="UNISEX">Unisex</option>
                  <option value="MEN">Men</option>
                  <option value="WOMEN">Women</option>
                </select>
              </Field>
              <label className="adm-check">
                <input type="checkbox" checked={p.isNew} onChange={(e) => set("isNew", e.target.checked)} /> “New” badge
              </label>
              <label className="adm-check">
                <input type="checkbox" checked={p.isFeatured} onChange={(e) => set("isFeatured", e.target.checked)} /> Feature on the home page
              </label>
              {options.tags.length ? (
                <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
                  <legend className="mono muted" style={{ marginBottom: 8 }}>
                    Tags
                  </legend>
                  <div className="fchips">
                    {options.tags.map((tag) => {
                      const on = p.tagIds.includes(tag.id);
                      return (
                        <button
                          key={tag.id}
                          type="button"
                          className={cn("chip", on && "on")}
                          aria-pressed={on}
                          onClick={() => set("tagIds", on ? p.tagIds.filter((x) => x !== tag.id) : [...p.tagIds, tag.id])}
                        >
                          {tag.label}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              ) : null}
            </div>
          </section>
        </div>
      </div>
    </form>
  );
}
