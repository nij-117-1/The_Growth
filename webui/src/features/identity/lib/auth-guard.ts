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
import type { UserIdentity } from "../types";
import { getTokenFromCookie } from "@/features/auth/lib/jwt";
import { getAuthMode } from "@/features/auth/lib/mode";
import { findUserByUsername } from "@/features/auth/lib/user-store";
import { hasAdminRole, safeNextPath } from "@/features/auth/lib/policy";
import { PATH_HEADER } from "@/lib/request-path";

export function isProduction(): boolean {
  return (process.env.NEXT_PUBLIC_APP_MODE || process.env.NODE_ENV) === "production";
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

async function localIdentity(): Promise<UserIdentity | null> {
  const token = await getTokenFromCookie();
  if (!token) return null;
  const user = await findUserByUsername(token.username);
  if (!user || !user.active || (user.sessionVersion ?? 0) !== (token.sv ?? 0)) return null;
  return {
    username: user.username,
    email: user.email,
    groups: user.roles,
    logoutUrl: "/login?action=logout",
    authSource: "local",
  };
}

/** The signed-in user, or null. Never redirects. Cached for the length of one request. */
export const getSession = cache(async (): Promise<UserIdentity | null> => {
  if ((await getAuthMode()) === "standard") return localIdentity();
  return (await ssoIdentity()) ?? (await localIdentity());
});

/** The signed-in user. Redirects to sign-in when there is none. */
export async function validateIdentity(): Promise<UserIdentity> {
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

/** For admin pages and layouts: everyone else goes to the dashboard with an explanation. */
export async function requireAdminPage(): Promise<UserIdentity> {
  const identity = await validateIdentity();
  if (!hasAdminRole(identity.groups)) redirect("/dashboard?denied=admin");
  return identity;
}
