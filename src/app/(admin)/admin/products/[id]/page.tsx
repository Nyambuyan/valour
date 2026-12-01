import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductEditor } from "@/components/admin/ProductEditor";
import { requireAdminPage } from "@/lib/auth";
import { getAdminProductInput, getAdminProductOptions } from "@/services/admin-product.service";

export const metadata: Metadata = { title: "Edit product — Admin", robots: { index: false } };

export default async function EditProductPage({ params }: PageProps<"/admin/products/[id]">) {
  const { id } = await params;
  await requireAdminPage(`/admin/products/${id}`);
  const [input, options] = await Promise.all([getAdminProductInput(id), getAdminProductOptions()]);
  if (!input) notFound();
  // Keyed by id so navigating between products resets the editor state.
  return <ProductEditor key={input.id} initial={input} options={options} />;
}
