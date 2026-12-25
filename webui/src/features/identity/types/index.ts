// src/features/identity/types/index.ts
/**
 * Core identity types supporting both Proxy Header Auth and JWT Session Auth.
 * UserIdentity is the universal interface consumed by the application.
 */

/**
 * Represents the authenticated user identity returned by the auth guard.
 * Used universally across the app regardless of auth method (Proxy or JWT).
 */
export interface UserIdentity {
  username: string;
  email: string;
  groups: string[];
  logoutUrl: string;
  /** How this request was authenticated. "dev" is the non-production fallback user. */
  authSource: 'local' | 'sso' | 'dev';
  /** Local accounts only: an admin set the password, so the user must choose their own first. */
  mustChangePassword?: boolean;
}

/**
 * Database record structure for local JSON storage.
 * Contains sensitive hashed password - never expose to client.
 */
export interface UserRecord {
  username: string;
  email: string;
  passwordHash: string;
  roles: string[];
  active: boolean;
  createdAt: string;
  /** Consecutive failed password attempts. Reset on success or admin re-activation. */
  failedLoginAttempts?: number;
  /** Raised to sign out every existing session of this account. */
  sessionVersion?: number;
  lastLoginAt?: string;
  /** Set after an admin chose the password; cleared when the user changes it. */
  mustChangePassword?: boolean;
  /** Self-registered and never activated by an admin. */
  pendingApproval?: boolean;
  /** Session ids that were signed out. Old entries are dropped after 100. */
  revokedSessions?: string[];
}

export type UserUpdates = Partial<Omit<UserRecord, 'username' | 'createdAt'>>;

/** What the browser may see about an account. Never add the password hash here. */
export interface PublicUser {
  username: string;
  email: string;
  roles: string[];
  status: 'active' | 'pending' | 'inactive';
  locked: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

/**
 * JWT Payload structure for session tokens.
 * Mirrors UserIdentity but uses 'roles' instead of 'groups' for consistency with RBAC.
 */
export interface JWTPayload {
  username: string;
  email: string;
  roles: string[];
  /** Session version at sign-in. Missing on older tokens, which counts as 0. */
  sv?: number;
  /** Session id. Signing out adds it to the user's revokedSessions. */
  sid?: string;
  /** Sign-in time in seconds. The session ends 7 days after it, whatever the refreshes. */
  ss?: number;
  exp: number;
  iat: number;
}