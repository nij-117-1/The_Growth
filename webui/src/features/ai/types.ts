// src/features/ai/types.ts
/** Client-safe AI types. No secret values ever appear here. */

export type AiSource = "user" | "shared" | "none";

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
  baseUrl: string;
  hasApiKey: boolean;
  isDefault: boolean;
  updatedAt: string | null;
}

export interface AiProfileInput {
  /** Omit to create a profile. */
  id?: string;
  name: string;
  modelName: string;
  baseUrl: string;
  /** Required for a new profile. Omit on edit to keep the stored key. */
  apiKey?: string;
}

/** A profile the switcher can pick: the user's own profiles, plus the admin shared key when it is set. */
export interface AiProfileOption {
  id: string;
  name: string;
  modelName: string;
  kind: "own" | "shared";
  isDefault: boolean;
}

/** What the navbar switcher shows for the page the user is on. */
export interface PageModelState {
  pagePath: string;
  profiles: AiProfileOption[];
  selectedId: string | null;
  /** True when the user picked this profile on this page. False means it is the default. */
  selectedFromPage: boolean;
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
  /** Values the user typed. Empty means the default chat profile is used. */
  baseUrl: string;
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
  baseUrl: string;
  model: string;
  voice: string;
  /** Empty keeps the saved key. */
  apiKey: string;
}
