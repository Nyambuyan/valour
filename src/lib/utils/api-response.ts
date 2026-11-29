import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError } from "@/services/base.service";
import type {
  ApiErrorDetail,
  ApiErrorResponse,
  ApiSuccessResponse,
} from "@/types";

export function apiSuccess<T>(
  data: T,
  status = 200,
): NextResponse<ApiSuccessResponse<T>> {
  return NextResponse.json(
    {
      success: true,
      data,
    },
    { status },
  );
}

export function apiError(
  code: string,
  message: string,
  status: number,
  details?: ApiErrorDetail[],
): NextResponse<ApiErrorResponse> {
  return NextResponse.json(
    {
      success: false,
      error: {
        code,
        message,
        ...(details && details.length > 0 ? { details } : {}),
      },
    },
    { status },
  );
}

/**
 * Maps thrown domain errors and Zod validation errors to safe HTTP responses
 * without leaking internal stack traces or credentials.
 */
export function handleApiError(error: unknown): NextResponse<ApiErrorResponse> {
  if (error instanceof ZodError) {
    const details: ApiErrorDetail[] = error.issues.map((issue) => ({
      field: issue.path.join(".") || undefined,
      message: issue.message,
    }));
    return apiError("VALIDATION_ERROR", "Invalid request payload", 400, details);
  }

  if (error instanceof AppError) {
    return apiError(error.code, error.message, error.statusCode);
  }

  return apiError("INTERNAL_SERVER_ERROR", "An unexpected error occurred", 500);
}
