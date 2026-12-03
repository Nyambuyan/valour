import type { UserRole } from "@/types";

export const USER_ROLES: Record<UserRole, UserRole> = {
  CUSTOMER: "CUSTOMER",
  ADMIN: "ADMIN",
} as const;

export const SESSION_COOKIE_NAME = "valour_session" as const;
/** Signed out after this long without any activity (every request or page interaction extends it). */
export const SESSION_IDLE_TIMEOUT_SECONDS = 10 * 60;
/** How often page activity tells the server "still here". */
export const SESSION_KEEPALIVE_INTERVAL_MS = 60 * 1000;
