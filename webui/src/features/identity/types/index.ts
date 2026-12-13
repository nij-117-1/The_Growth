// src/features/identity/types/index.ts
/**
 * Shared identity types used by the auth guard, navbar, and user menu.
 */

export interface UserIdentity {
  username: string;
  email: string;
  groups: string[];
  logoutUrl: string;
}

export interface UserRecord {
  username: string;
  email: string;
  passwordHash: string;
  roles: string[];
  active: boolean;
  createdAt: string;
}

export interface JWTPayload {
  username: string;
  email: string;
  roles: string[];
  iat?: number;
  exp?: number;
}
