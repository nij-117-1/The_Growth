// src/features/ai/types.ts
/** Client-safe AI configuration types. No secret values ever appear here. */

export type AiSource = "user" | "shared" | "none";

/** What the browser is allowed to see about a user's own AI configuration. */
export interface AiSettingsView {
  modelName: string;
  baseUrl: string;
  hasApiKey: boolean;
  updatedAt: string | null;
}

/** Shared (admin-configured) AI settings, visible to admins only. */
export type SharedAiSettingsView = AiSettingsView;

/** Input accepted when saving. `apiKey` is optional: omit it to keep the stored key. */
export interface AiSettingsInput {
  modelName: string;
  baseUrl: string;
  apiKey?: string;
}

export interface AiStatus {
  configured: boolean;
  source: AiSource;
  modelName: string;
}
