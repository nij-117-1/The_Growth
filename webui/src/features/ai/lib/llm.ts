// src/features/ai/lib/llm.ts
/**
 * Server-only model resolver. Every AI feature calls getLlmForCurrentUser() inside a server
 * action, then passes the client to runStructured() (structured.ts).
 *
 * Each call asks for a tier: "light" (fast, cheap) or "complex" (most capable). Calls that do not
 * say are "complex", which keeps the old single-model behaviour.
 *
 * Which profile a call uses, for its tier:
 *   1. The profile the user picked for this tier on the page they are on (the ai_page cookie).
 *   2. The user's default profile for this tier.
 *   3. The user's first profile of this tier.
 *   4. The user's default or first profile of the other tier (so a tier with no model still works).
 *   5. The admin shared key, if one is set.
 *   6. Otherwise AiNotConfiguredError.
 */
import "server-only";
import OpenAI from "openai";
import { cookies } from "next/headers";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { UserFacingError } from "@/lib/action-result";
import { hasAdminRole } from "@/features/auth/lib/policy";
import type { UserIdentity } from "@/features/identity/types";
import {
  AI_PAGE_COOKIE,
  DEFAULT_MODEL_TIER,
  SHARED_PROFILE_ID,
  SHARED_PROFILE_NAME,
  type AiSource,
  type AiStatus,
  type ModelTier,
} from "../types";
import { getSharedConfig, getUserState, revealApiKey, tierOf, type StoredProfile } from "./store";
import { createRateLimiter } from "./rate-limit";

/** Per-request timeout. Vision and long generations can take a while, so this is generous. */
const REQUEST_TIMEOUT_MS = 90_000;
const MAX_PAGE_PATH_LENGTH = 200;

const DEFAULT_AI_CALLS_PER_MINUTE = 30;
const RATE_WINDOW_MS = 60_000;

/** Reads AI_CALLS_PER_MINUTE. A missing or invalid value (not a positive integer) uses the default. */
function aiCallsPerMinute(raw: string | undefined): number {
  const value = raw?.trim() ?? "";
  if (!/^\d+$/.test(value)) return DEFAULT_AI_CALLS_PER_MINUTE;
  const parsed = Number(value);
  return parsed > 0 ? parsed : DEFAULT_AI_CALLS_PER_MINUTE;
}

/**
 * Per-user cost guard for model calls. It is kept in memory, so it applies per server process.
 * With several server instances the effective limit is higher, because each instance counts on its own.
 */
const aiCallLimiter = createRateLimiter({
  limit: aiCallsPerMinute(process.env.AI_CALLS_PER_MINUTE),
  windowMs: RATE_WINDOW_MS,
});

export { AI_PAGE_COOKIE, SHARED_PROFILE_ID, SHARED_PROFILE_NAME };

export class AiNotConfiguredError extends UserFacingError {
  constructor() {
    super("Add a model profile in Settings > AI, or ask an admin to configure a shared key.");
    this.name = "AiNotConfiguredError";
  }
}

/** Thrown when a user has made too many AI calls in the current window. */
export class AiRateLimitError extends UserFacingError {
  constructor() {
    super("You have made many AI requests in a short time. Wait a minute and try again.");
    this.name = "AiRateLimitError";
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

/** Chat modes moved under /chat. Model choices stay stored under the old page keys. */
const PAGE_KEY_ALIASES: Record<string, string> = {
  "/chat/agents": "/chat",
};

/** Turns a raw path into a stable page key ("/utilities/vision/"  ->  "/utilities/vision"). Null if unusable. */
export function normalizePagePath(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const withoutQuery = raw.split(/[?#]/)[0];
  if (!withoutQuery.startsWith("/") || withoutQuery.includes("..") || withoutQuery.length > MAX_PAGE_PATH_LENGTH) {
    return null;
  }
  const path = withoutQuery.length > 1 ? withoutQuery.replace(/\/+$/, "") : withoutQuery;
  return PAGE_KEY_ALIASES[path] ?? path;
}

async function currentPagePath(): Promise<string | null> {
  try {
    const value = (await cookies()).get(AI_PAGE_COOKIE)?.value;
    return normalizePagePath(value ? decodeURIComponent(value) : null);
  } catch {
    return null;
  }
}

/** Picks the profile for a page and tier, following the order at the top of this file. Null if none is set. */
export async function resolveProfile(
  username: string,
  pagePath: string | null,
  tier: ModelTier = DEFAULT_MODEL_TIER,
): Promise<ResolvedProfile | null> {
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
  const toResolved = (p: StoredProfile): ResolvedProfile => ({
    id: p.id,
    name: p.name,
    source: "user",
    modelName: p.modelName,
    baseUrl: p.baseUrl,
    updatedAt: p.updatedAt ?? null,
    apiKeyEncrypted: p.apiKeyEncrypted,
  });

  const choice = pagePath ? state.pageSelections[pagePath]?.[tier] : undefined;
  if (choice === SHARED_PROFILE_ID && sharedProfile) return sharedProfile;
  const picked = choice ? state.profiles.find((p) => p.id === choice) : undefined;
  if (picked) return toResolved(picked);

  const other: ModelTier = tier === "light" ? "complex" : "light";
  const sameTier = state.profiles.filter((p) => tierOf(p) === tier);
  const otherTier = state.profiles.filter((p) => tierOf(p) === other);
  const fallback =
    sameTier.find((p) => p.id === state.defaults[tier]) ??
    sameTier[0] ??
    otherTier.find((p) => p.id === state.defaults[other]) ??
    otherTier[0];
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

/**
 * Builds a client for the signed-in user, using the profile for the page they are on.
 * Pass `tier: "light"` for short, simple actions. The default is "complex".
 */
export async function getLlmForCurrentUser(options: { tier?: ModelTier } = {}): Promise<ResolvedAi> {
  const identity = await getCurrentIdentity();
  if (!aiCallLimiter.take(identity.username)) throw new AiRateLimitError();
  const profile = await resolveProfile(identity.username, await currentPagePath(), options.tier ?? DEFAULT_MODEL_TIER);
  if (!profile) throw new AiNotConfiguredError();
  return buildClient(profile);
}

/** Counts one call against the user's per-minute limit. Throws AiRateLimitError when over. For calls that use an agent's own key. */
export function takeAiCallSlot(username: string): void {
  if (!aiCallLimiter.take(username)) throw new AiRateLimitError();
}

/** A client on the user's profile for a tier, without a page context. Null when no profile is set. Server only. */
export async function llmClientForUsername(username: string, tier: ModelTier): Promise<ResolvedAi | null> {
  takeAiCallSlot(username);
  const profile = await resolveProfile(username, null, tier);
  return profile ? buildClient(profile) : null;
}

/** Safe status summary for the browser (no secrets). */
export async function getAiStatusForUser(username: string): Promise<AiStatus> {
  const profile = await resolveProfile(username, null);
  if (!profile) return { configured: false, source: "none", modelName: "" };
  return { configured: true, source: profile.source, modelName: profile.modelName };
}
