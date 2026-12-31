// src/features/identity/lib/auth-guard.ts
/**
 * The one place that decides who is making a request.
 *
 * The only way in is a username and password. The session token is checked against the stored
 * account on every request, so deactivation, deletion, role changes and "sign out everywhere"
 * apply at once. A request without a good session is sent to the sign-in page.
 */
import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import type { JWTPayload, UserIdentity, UserRecord } from "../types";
import { getTokenFromCookie, SESSION_MAX_SECONDS } from "@/features/auth/lib/jwt";
import { findUserByUsername } from "@/features/auth/lib/user-store";
import { hasAdminRole, safeNextPath } from "@/features/auth/lib/policy";
import { PATH_HEADER } from "@/lib/request-path";

/**
 * The stored account behind a token, or null if the session is no longer good:
 * account deleted or deactivated, "sign out everywhere" since sign-in, this session signed
 * out, the 7-day session limit reached, or an old token without sid/ss (sign in once after upgrade).
 * Reads the store on every call, so revocation applies on the next request.
 */
export async function resolveLocalSession(token: JWTPayload): Promise<UserRecord | null> {
  if (!token.sid || !token.ss) return null;
  const user = await findUserByUsername(token.username);
  if (!user || !user.active) return null;
  if ((user.sessionVersion ?? 0) !== (token.sv ?? 0)) return null;
  if (user.revokedSessions?.includes(token.sid)) return null;
  if (Date.now() / 1000 - token.ss > SESSION_MAX_SECONDS) return null;
  return user;
}

/** The signed-in user, or null. Never redirects. Cached for the length of one request. */
export const getSession = cache(async (): Promise<UserIdentity | null> => {
  const token = await getTokenFromCookie();
  if (!token) return null;
  const user = await resolveLocalSession(token);
  if (!user) return null;
  return {
    username: user.username,
    email: user.email,
    groups: user.roles,
    mustChangePassword: Boolean(user.mustChangePassword),
  };
});

/** The signed-in user. Redirects to sign-in when there is none. */
/**
 * Cached per request: the layout, the guards, the Navbar and pages all call this,
 * so it runs once per render instead of once per caller.
 */
export const validateIdentity = cache(validateIdentityUncached);

async function validateIdentityUncached(): Promise<UserIdentity> {
  const session = await getSession();
  if (session) return session;

  const params = new URLSearchParams();
  if ((await cookies()).has("auth_token")) params.set("reason", "expired");
  const path = (await headers()).get(PATH_HEADER);
  if (path && safeNextPath(path) !== "/dashboard") params.set("next", path);
  const query = params.toString();
  redirect(query ? `/login?${query}` : "/login");
}

/**
 * For the authenticated layout and templates. An account whose password an admin set must
 * change it before using the app, so every page except the account settings redirects there.
 * Server Actions still need their own validateIdentity() check.
 */
export async function requireAccountReady(): Promise<UserIdentity> {
  const identity = await validateIdentity();
  if (!identity.mustChangePassword) return identity;
  // The header carries the query string too, so compare the path without it.
  const path = ((await headers()).get(PATH_HEADER) ?? "").split("?")[0];
  if (path === "/settings/account" || path.startsWith("/settings/account/")) return identity;
  redirect("/settings/account?required=password");
}

/** For admin pages and layouts: everyone else goes to the dashboard with an explanation. */
export async function requireAdminPage(): Promise<UserIdentity> {
  const identity = await validateIdentity();
  if (!hasAdminRole(identity.groups)) redirect("/dashboard?denied=admin");
  return identity;
}
