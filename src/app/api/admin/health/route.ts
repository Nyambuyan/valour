import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { apiSuccess, handleApiError } from "@/lib/utils/api-response";
import { getSystemHealthReport } from "@/services";

/**
 * Server-protected admin health endpoint.
 * Enforces real server-side admin authorization via `requireAdmin()`.
 */
export async function GET() {
  try {
    await connection();
    const session = await requireAdmin();
    const report = await getSystemHealthReport();

    return apiSuccess({
      adminId: session.user.id,
      report,
    });
  } catch (error: unknown) {
    return handleApiError(error);
  }
}
