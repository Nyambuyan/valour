/**
 * Authentication and authorization domain types.
 * Roles must always be verified from the database on the server.
 */

export type UserRole = "CUSTOMER" | "ADMIN";

export interface SessionUser {
  id: string;
  email: string;
  name: string | null;
  role: UserRole;
  emailVerified: boolean;
}

export interface AuthSession {
  sessionId: string;
  user: SessionUser;
  expiresAt: Date;
}
