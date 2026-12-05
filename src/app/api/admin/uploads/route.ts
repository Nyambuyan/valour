import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { storeProductImage } from "@/lib/storage/images";
import { apiError, apiSuccess, handleApiError } from "@/lib/utils/api-response";

/**
 * Admin image upload (multipart field "file"). Uses a Route Handler rather than a
 * Server Action because product photos exceed the 1 MB action body limit.
 */
export async function POST(request: Request) {
  try {
    await connection();
    const session = await requireAdmin();
    if (!(await checkRateLimit(`upload:${session.user.id}`, { limit: 60, windowMs: 10 * 60 * 1000 })).ok) {
      return apiError("RATE_LIMITED", "Too many uploads — wait a few minutes", 429);
    }

    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return apiError("VALIDATION_ERROR", "missing_file", 400);

    const url = await storeProductImage(file);
    return apiSuccess({ url }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
