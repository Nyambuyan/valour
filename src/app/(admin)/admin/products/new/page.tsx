import type { Metadata } from "next";
import { ProductEditor } from "@/components/admin/ProductEditor";
import { requireAdminPage } from "@/lib/auth";
import { getAdminProductOptions } from "@/services/admin-product.service";

export const metadata: Metadata = { title: "New product — Admin", robots: { index: false } };

export default async function NewProductPage() {
  await requireAdminPage("/admin/products/new");
  const options = await getAdminProductOptions();
  return <ProductEditor initial={null} options={options} />;
}
