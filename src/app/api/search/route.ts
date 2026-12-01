import { connection, type NextRequest } from "next/server";
import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/utils/api-response";
import { searchProducts } from "@/services";

const querySchema = z.object({ q: z.string().trim().min(2).max(80) });

export interface SearchSuggestion {
  slug: string;
  name: { mn: string; en: string };
  priceMnt: number;
  imageUrl: string;
  wardrobe: { mn: string; en: string } | null;
}

/** Autocomplete: up to 6 typo-tolerant matches for the search overlay. */
export async function GET(request: NextRequest) {
  try {
    await connection();
    const parsed = querySchema.safeParse({ q: request.nextUrl.searchParams.get("q") ?? "" });
    if (!parsed.success) return apiSuccess<SearchSuggestion[]>([]);

    const products = await searchProducts(parsed.data.q, 24);
    const suggestions: SearchSuggestion[] = products.slice(0, 6).map((p) => ({
      slug: p.slug,
      name: p.name,
      priceMnt: p.priceMnt,
      imageUrl: p.colors[0]?.imageUrl ?? "/images/valour/logo.svg",
      wardrobe: p.wardrobe?.name ?? null,
    }));
    return apiSuccess(suggestions);
  } catch (error) {
    return handleApiError(error);
  }
}
