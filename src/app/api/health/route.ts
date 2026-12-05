import { connection } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/utils/api-response";
import { getSystemHealthReport } from "@/services";

/**
 * Public health check for uptime monitors: just "ok" or "degraded".
 * Details (which settings are missing, database errors) are admin-only at
 * /api/admin/health, so strangers learn nothing about the setup.
 */
export async function GET() {
  try {
    await connection();
    const report = await getSystemHealthReport();
    const statusCode = report.status === "ok" ? 200 : 503;

    return apiSuccess({ status: report.status, timestamp: report.timestamp }, statusCode);
  } catch (error: unknown) {
    return handleApiError(error);
  }
}
