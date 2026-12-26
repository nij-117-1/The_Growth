// src/features/identity/lib/auth-guard.ts
/**
 * The one place that decides who is making a request.
 *
 * - Password sessions: the JWT is checked against the stored account on every request,
 *   so deactivation, deletion, role changes and "sign out everywhere" apply at once.
 * - SSO headers: trusted in production only when SSO_HEADER_AUTH=true, because anyone
 *   who can reach the app directly can send them.
 * - Outside production a fallback admin user is returned when nobody is signed in.
 */
import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import type { JWTPayload, UserIdentity, UserRecord } from "../types";
import { getTokenFromCookie, SESSION_MAX_SECONDS } from "@/features/auth/lib/jwt";
import { getAuthMode } from "@/features/auth/lib/mode";
import { findUserByUsername } from "@/features/auth/lib/user-store";
import { hasAdminRole, safeNextPath } from "@/features/auth/lib/policy";
import { PATH_HEADER } from "@/lib/request-path";

/**
 * Production if either flag says so. A build that sets NEXT_PUBLIC_APP_MODE to anything
 * else (staging, dev) must not turn the dev fallback on while NODE_ENV is production.
 */
export function isProduction(): boolean {
  return process.env.NODE_ENV === "production" || process.env.NEXT_PUBLIC_APP_MODE === "production";
}

export function isSsoEnabled(): boolean {
  return process.env.SSO_HEADER_AUTH === "true";
}

function env(name: string, legacy: string, fallback: string): string {
  return process.env[name] || process.env[legacy] || fallback;
}

async function ssoIdentity(): Promise<UserIdentity | null> {
  if (isProduction() && !isSsoEnabled()) return null;
  const list = await headers();
  const username = list.get(env("SSO_USER_HEADER", "NEXT_PUBLIC_AUTH_USER_HEADER", "x-authentik-username"));
  if (!username) return null;
  const email = list.get(env("SSO_EMAIL_HEADER", "NEXT_PUBLIC_AUTH_EMAIL_HEADER", "x-authentik-email"));
  const groups = list.get(env("SSO_GROUPS_HEADER", "NEXT_PUBLIC_AUTH_GROUPS_HEADER", "x-authentik-groups"));
  return {
    username,
    email: email || "n/a",
    // Authentik separates groups with "|", other proxies with ",".
    groups: groups ? groups.split(/[,|]/).map((g) => g.trim()).filter(Boolean) : [],
    logoutUrl: env("SSO_LOGOUT_URL", "NEXT_PUBLIC_LOGOUT_URL", "#"),
    authSource: "sso",
  };
}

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

async function localIdentity(): Promise<UserIdentity | null> {
  const token = await getTokenFromCookie();
  if (!token) return null;
  const user = await resolveLocalSession(token);
  if (!user) return null;
  return {
    username: user.username,
    email: user.email,
    groups: user.roles,
    logoutUrl: "/login?action=logout",
    authSource: "local",
    mustChangePassword: Boolean(user.mustChangePassword),
  };
}

/** The signed-in user, or null. Never redirects. Cached for the length of one request. */
export const getSession = cache(async (): Promise<UserIdentity | null> => {
  if ((await getAuthMode()) === "standard") return localIdentity();
  return (await ssoIdentity()) ?? (await localIdentity());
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

  const mode = await getAuthMode();
  if (!isProduction()) {
    return mode === "standard"
      ? { username: "dev_user", email: "dev@localhost", groups: ["admin", "developers"], logoutUrl: "#", authSource: "dev" }
      : { username: "sso_dev_user", email: "sso-dev@localhost", groups: ["admin", "sso-tester"], logoutUrl: "#", authSource: "dev" };
  }

  if (mode === "authentic" && isSsoEnabled()) redirect("/unauthorized");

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
  const path = (await headers()).get(PATH_HEADER) ?? "";
  if (path === "/settings/account" || path.startsWith("/settings/account/")) return identity;
  redirect("/settings/account?required=password");
}

/** For admin pages and layouts: everyone else goes to the dashboard with an explanation. */
export async function requireAdminPage(): Promise<UserIdentity> {
  const identity = await validateIdentity();
  if (!hasAdminRole(identity.groups)) redirect("/dashboard?denied=admin");
  return identity;
}
