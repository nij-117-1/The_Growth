// src/features/ai/types.ts
/** Client-safe AI types. No secret values ever appear here. */

export type AiSource = "user" | "shared" | "none";

/**
 * The kind of work a model is used for.
 * - light: fast and cheap. Short, simple, high-volume actions.
 * - complex: most capable. Long, reasoning-heavy, or multi-step actions.
 */
export type ModelTier = "light" | "complex";

export const MODEL_TIERS: readonly ModelTier[] = ["light", "complex"];

/** Tier used by any call that does not say which one it wants. Keeps today's behaviour (the single model). */
export const DEFAULT_MODEL_TIER: ModelTier = "complex";

export const MODEL_TIER_LABELS: Record<ModelTier, string> = {
  light: "Light",
  complex: "Complex",
};

export const MODEL_TIER_HINTS: Record<ModelTier, string> = {
  light: "Fast and low cost. For short, simple, high-volume actions.",
  complex: "Most capable. For long, reasoning-heavy, or multi-step actions.",
};

/** Shared (admin-configured) AI settings, visible to admins only. */
export interface AiSettingsView {
  modelName: string;
  baseUrl: string;
  hasApiKey: boolean;
  updatedAt: string | null;
}

export type SharedAiSettingsView = AiSettingsView;

/** Input accepted when saving the shared key. `apiKey` is optional: omit it to keep the stored key. */
export interface AiSettingsInput {
  modelName: string;
  baseUrl: string;
  apiKey?: string;
}

/** One of the signed-in user's model profiles, as shown in AI Settings. */
export interface AiProfileView {
  id: string;
  name: string;
  modelName: string;
  /** True when a custom base URL is saved. The address itself never reaches the browser. */
  customEndpoint: boolean;
  hasApiKey: boolean;
  tier: ModelTier;
  /** True when this profile is the default for its tier. */
  isDefault: boolean;
  updatedAt: string | null;
}

/** The default profile id for each tier. Null when the user has no profile of that tier. */
export type TierDefaults = Record<ModelTier, string | null>;

export interface AiProfileInput {
  /** Omit to create a profile. */
  id?: string;
  name: string;
  modelName: string;
  /** Omit to keep the saved address; empty to use the default OpenAI endpoint. */
  baseUrl?: string;
  tier: ModelTier;
  /** Required for a new profile. Omit on edit to keep the stored key. */
  apiKey?: string;
}

/**
 * A profile the switcher can pick. `tier` is the user's own profile's tier. It is null for the
 * admin shared key, which can serve either tier.
 */
export interface AiProfileOption {
  id: string;
  name: string;
  modelName: string;
  kind: "own" | "shared";
  tier: ModelTier | null;
  isDefault: boolean;
}

/** The choice for one tier on one page. */
export interface TierSelection {
  /** Profile that will serve this tier on this page. Null when nothing is set up. */
  selectedId: string | null;
  /** True when the user picked this profile on this page. False means it is the tier default. */
  selectedFromPage: boolean;
}

/** What the navbar switcher shows for the page the user is on. */
export interface PageModelState {
  pagePath: string;
  profiles: AiProfileOption[];
  selections: Record<ModelTier, TierSelection>;
}

export interface AiStatus {
  configured: boolean;
  source: AiSource;
  modelName: string;
}

/** Cookie the navbar sets to the current page path. Server actions read it to pick the page's profile. */
export const AI_PAGE_COOKIE = "ai_page";

/** Window event fired after profiles change, so the navbar switcher reloads. */
export const AI_PROFILES_CHANGED_EVENT = "ai-profiles-changed";

/** Id used for the admin shared key in selections and the switcher. */
export const SHARED_PROFILE_ID = "shared";
export const SHARED_PROFILE_NAME = "Shared (admin key)";

/** Speech connection as the browser sees it. The key is never included, only whether one is saved. */
export interface SpeechConfigView {
  /** True when a custom base URL is saved. The address itself never reaches the browser. */
  customEndpoint: boolean;
  model: string;
  voice: string;
  hasApiKey: boolean;
  configured: boolean;
  /** Speech base URL or key is filled from the default chat profile. */
  usesChatFallback: boolean;
}

export interface SpeechSettingsView {
  tts: SpeechConfigView;
  transcription: SpeechConfigView;
}

export interface SpeechConfigInput {
  /** Omit to keep the saved address; empty to use the default chat profile's endpoint. */
  baseUrl?: string;
  model: string;
  voice: string;
  /** Empty keeps the saved key. */
  apiKey: string;
}
