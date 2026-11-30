import type { UserRole } from "@/types";

export const USER_ROLES: Record<UserRole, UserRole> = {
  CUSTOMER: "CUSTOMER",
  ADMIN: "ADMIN",
} as const;

export const SESSION_COOKIE_NAME = "valour_session" as const;
export const DEFAULT_SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
