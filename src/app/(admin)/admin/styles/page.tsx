import type { Metadata } from "next";
import { StyleManager } from "@/components/admin/StyleManager";
import { requireAdminPage } from "@/lib/auth";
import { listAdminStyles } from "@/services/admin-style.service";

export const metadata: Metadata = { title: "Styles — Admin", robots: { index: false } };

/**
 * The shop navigation: main styles (first row on /products) and each style's
 * product types (third row). Men / Women is set per product.
 */
export default async function AdminStylesPage() {
  await requireAdminPage("/admin/styles");
  const styles = await listAdminStyles();
  const active = styles.filter((s) => s.isActive).length;

  return (
    <>
      <div className="adm-head">
        <div>
          <div className="mono muted">
            {active} shown in the shop{styles.length > active ? ` · ${styles.length - active} hidden` : ""}
          </div>
          <h1 className="serif">Styles</h1>
        </div>
      </div>
      <p className="muted" style={{ margin: "0 0 22px", maxWidth: 620 }}>
        Styles are the first row of the shop navigation; each style has its own product types (Jacket, Trouser…). Pick a
        product&apos;s style, type and Men / Women in the product editor. The order here is the order in the shop.
      </p>
      <StyleManager styles={styles} />
    </>
  );
}
