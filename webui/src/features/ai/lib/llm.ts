// src/features/ai/lib/llm.ts
/**
 * Server-only model resolver. Every AI feature calls getLlmForCurrentUser() inside a server
 * action, then passes the client to runStructured() (structured.ts).
 *
 * Which profile a call uses:
 *   1. The profile the user picked for the page they are on (the ai_page cookie).
 *   2. The user's default profile.
 *   3. The user's first profile.
 *   4. The admin shared key, if one is set.
 *   5. Otherwise AiNotConfiguredError.
 */
import "server-only";
import OpenAI from "openai";
import { cookies } from "next/headers";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { hasAdminRole } from "@/features/auth/lib/policy";
import type { UserIdentity } from "@/features/identity/types";
import { AI_PAGE_COOKIE, SHARED_PROFILE_ID, SHARED_PROFILE_NAME, type AiSource, type AiStatus } from "../types";
import { getSharedConfig, getUserState, revealApiKey } from "./store";

/** Per-request timeout. Vision and long generations can take a while, so this is generous. */
const REQUEST_TIMEOUT_MS = 90_000;
const MAX_PAGE_PATH_LENGTH = 200;

export { AI_PAGE_COOKIE, SHARED_PROFILE_ID, SHARED_PROFILE_NAME };

export class AiNotConfiguredError extends Error {
  constructor() {
    super("Add a model profile in Settings > AI, or ask an admin to configure a shared key.");
    this.name = "AiNotConfiguredError";
  }
}

/** A profile chosen for one call. The key stays encrypted here until a client is built. */
export interface ResolvedProfile {
  id: string;
  name: string;
  source: Exclude<AiSource, "none">;
  modelName: string;
  baseUrl: string;
  apiKeyEncrypted: string;
  /** When the profile was last edited. Agents compare it to detect a stale copy. */
  updatedAt: string | null;
}

export interface ResolvedAi {
  source: Exclude<AiSource, "none">;
  profileId: string;
  profileName: string;
  modelName: string;
  client: OpenAI;
}

/** Returns the signed-in identity. Used by every AI action to scope data per user. */
export async function getCurrentIdentity(): Promise<UserIdentity> {
  return validateIdentity();
}

export function isAdmin(identity: UserIdentity): boolean {
  return hasAdminRole(identity.groups);
}

/** Turns a raw path into a stable page key ("/tools/vision/"  ->  "/tools/vision"). Null if unusable. */
export function normalizePagePath(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const withoutQuery = raw.split(/[?#]/)[0];
  if (!withoutQuery.startsWith("/") || withoutQuery.includes("..") || withoutQuery.length > MAX_PAGE_PATH_LENGTH) {
    return null;
  }
  return withoutQuery.length > 1 ? withoutQuery.replace(/\/+$/, "") : withoutQuery;
}

async function currentPagePath(): Promise<string | null> {
  try {
    const value = (await cookies()).get(AI_PAGE_COOKIE)?.value;
    return normalizePagePath(value ? decodeURIComponent(value) : null);
  } catch {
    return null;
  }
}

/** Picks the profile for a page, following the order at the top of this file. Null if none is set. */
export async function resolveProfile(username: string, pagePath: string | null): Promise<ResolvedProfile | null> {
  const state = await getUserState(username);
  const shared = await getSharedConfig();
  const sharedProfile: ResolvedProfile | null = shared
    ? {
        id: SHARED_PROFILE_ID,
        name: SHARED_PROFILE_NAME,
        source: "shared",
        modelName: shared.modelName,
        baseUrl: shared.baseUrl,
        apiKeyEncrypted: shared.apiKeyEncrypted,
        updatedAt: shared.updatedAt ?? null,
      }
    : null;
  const toResolved = (p: (typeof state.profiles)[number]): ResolvedProfile => ({
    id: p.id,
    name: p.name,
    source: "user",
    modelName: p.modelName,
    baseUrl: p.baseUrl,
    updatedAt: p.updatedAt ?? null,
    apiKeyEncrypted: p.apiKeyEncrypted,
  });

  const choice = pagePath ? state.pageSelections[pagePath] : undefined;
  if (choice === SHARED_PROFILE_ID && sharedProfile) return sharedProfile;
  const picked = choice ? state.profiles.find((p) => p.id === choice) : undefined;
  if (picked) return toResolved(picked);

  const fallback = state.profiles.find((p) => p.id === state.defaultProfileId) ?? state.profiles[0];
  if (fallback) return toResolved(fallback);

  return sharedProfile;
}

/** Looks up one profile the user owns, or the admin shared key when its id is "shared". Null if not found. */
export async function resolveProfileById(username: string, profileId: string): Promise<ResolvedProfile | null> {
  if (profileId === SHARED_PROFILE_ID) {
    const shared = await getSharedConfig();
    if (!shared) return null;
    return {
      id: SHARED_PROFILE_ID,
      name: SHARED_PROFILE_NAME,
      source: "shared",
      modelName: shared.modelName,
      baseUrl: shared.baseUrl,
      apiKeyEncrypted: shared.apiKeyEncrypted,
      updatedAt: shared.updatedAt ?? null,
    };
  }
  const state = await getUserState(username);
  const picked = state.profiles.find((p) => p.id === profileId);
  if (!picked) return null;
  return {
    id: picked.id,
    name: picked.name,
    source: "user",
    modelName: picked.modelName,
    baseUrl: picked.baseUrl,
    apiKeyEncrypted: picked.apiKeyEncrypted,
    updatedAt: picked.updatedAt ?? null,
  };
}

function buildClient(profile: ResolvedProfile): ResolvedAi {
  return {
    source: profile.source,
    profileId: profile.id,
    profileName: profile.name,
    modelName: profile.modelName.trim(),
    client: new OpenAI({
      apiKey: revealApiKey(profile).trim(),
      ...(profile.baseUrl ? { baseURL: profile.baseUrl.trim() } : {}),
      timeout: REQUEST_TIMEOUT_MS,
      maxRetries: 1,
    }),
  };
}

/** Builds a client for the signed-in user, using the profile for the page they are on. */
export async function getLlmForCurrentUser(): Promise<ResolvedAi> {
  const identity = await getCurrentIdentity();
  const profile = await resolveProfile(identity.username, await currentPagePath());
  if (!profile) throw new AiNotConfiguredError();
  return buildClient(profile);
}

/** Safe status summary for the browser (no secrets). */
export async function getAiStatusForUser(username: string): Promise<AiStatus> {
  const profile = await resolveProfile(username, null);
  if (!profile) return { configured: false, source: "none", modelName: "" };
  return { configured: true, source: profile.source, modelName: profile.modelName };
}
