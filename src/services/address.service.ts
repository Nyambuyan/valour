import "server-only";
import { ULAANBAATAR } from "@/config/checkout";
import { getPrismaClient } from "@/db";

export interface SavedAddress {
  id: string;
  recipientName: string;
  phone: string;
  area: "ulaanbaatar" | "countryside";
  city: string;
  district: string;
  khoroo: string;
  line1: string;
  line2: string;
  notes: string;
}

/** The customer's saved delivery addresses, default first. */
export async function listUserAddresses(userId: string): Promise<SavedAddress[]> {
  const rows = await getPrismaClient().address.findMany({
    where: { userId },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    take: 10,
  });
  return rows.map((a) => ({
    id: a.id,
    recipientName: a.recipientName,
    phone: a.phone,
    area: a.city === ULAANBAATAR ? "ulaanbaatar" : "countryside",
    city: a.city,
    district: a.district,
    khoroo: a.khoroo ?? "",
    line1: a.line1,
    line2: a.line2 ?? "",
    notes: a.notes ?? "",
  }));
}
