// src/features/ai/lib/llm.ts
/**
 * Server-only model resolver. Every AI feature calls getLlmForCurrentUser() inside a server
 * action or route handler, then passes the client to runStructured() (structured.ts) or
 * calls client.chat.completions directly.
 *
 * Resolution order:
 *   1. The signed-in user's own key (saved in Settings > AI).
 *   2. The admin-configured shared key, if one exists.
 *   3. Otherwise AiNotConfiguredError.
 *
 * The client is any OpenAI-compatible endpoint (baseUrl from settings, or the OpenAI default).
 */
import "server-only";
import OpenAI from "openai";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import type { UserIdentity } from "@/features/identity/types";
import type { AiSource, AiStatus } from "../types";
import { getSharedConfig, getUserConfig, revealApiKey, type StoredAiConfig } from "./store";

/** Per-request timeout. Vision and long generations can take a while, so this is generous. */
const REQUEST_TIMEOUT_MS = 90_000;

export class AiNotConfiguredError extends Error {
  constructor() {
    super("Add a model name and API key in Settings > AI, or ask an admin to configure a shared key.");
    this.name = "AiNotConfiguredError";
  }
}

export interface ResolvedAi {
  source: Exclude<AiSource, "none">;
  modelName: string;
  client: OpenAI;
}

/** Returns the signed-in identity. Used by every AI action to scope data per user. */
export async function getCurrentIdentity(): Promise<UserIdentity> {
  return validateIdentity();
}

export function isAdmin(identity: UserIdentity): boolean {
  return identity.groups.includes("admin");
}

function buildClient(config: StoredAiConfig, source: ResolvedAi["source"]): ResolvedAi {
  return {
    source,
    modelName: config.modelName.trim(),
    client: new OpenAI({
      apiKey: revealApiKey(config).trim(),
      ...(config.baseUrl ? { baseURL: config.baseUrl.trim() } : {}),
      timeout: REQUEST_TIMEOUT_MS,
      maxRetries: 1,
    }),
  };
}

async function resolveConfig(username: string): Promise<{ config: StoredAiConfig; source: ResolvedAi["source"] } | null> {
  const own = await getUserConfig(username);
  if (own) return { config: own, source: "user" };
  const shared = await getSharedConfig();
  if (shared) return { config: shared, source: "shared" };
  return null;
}

/** Builds a client for the given username. Throws AiNotConfiguredError if nothing is set. */
export async function getLlmForUser(username: string): Promise<ResolvedAi> {
  const resolved = await resolveConfig(username);
  if (!resolved) throw new AiNotConfiguredError();
  return buildClient(resolved.config, resolved.source);
}

/** Builds a client for the signed-in user. Use this from every AI server action. */
export async function getLlmForCurrentUser(): Promise<ResolvedAi> {
  const identity = await getCurrentIdentity();
  return getLlmForUser(identity.username);
}

/** Safe status summary for the browser (no secrets). */
export async function getAiStatusForUser(username: string): Promise<AiStatus> {
  const resolved = await resolveConfig(username);
  if (!resolved) return { configured: false, source: "none", modelName: "" };
  return {
    configured: true,
    source: resolved.source,
    modelName: resolved.config.modelName,
  };
}
