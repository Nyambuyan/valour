import { connection } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/utils/api-response";
import { getSystemHealthReport } from "@/services";

/**
 * Public system health endpoint.
 * Reports environment validation status and PostgreSQL connectivity without exposing secrets.
 */
export async function GET() {
  try {
    await connection();
    const report = await getSystemHealthReport();
    const statusCode = report.status === "ok" ? 200 : 503;

    return apiSuccess(report, statusCode);
  } catch (error: unknown) {
    return handleApiError(error);
  }
}
