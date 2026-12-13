// src/features/agent-builder/lib/studio-config.ts
/**
 * Types and field layouts for the Prompt Studio and Skill Studio. Client-safe:
 * no server imports, so the pages can use it too.
 */

export type StudioBody = Record<string, string>;

export interface StudioVersion {
  version: number;
  note: string;
  createdAt: string;
  body: StudioBody;
}

/** One library item. Its versions are append-only: a save or restore adds a version. */
export interface StudioItem {
  id: string;
  createdAt: string;
  updatedAt: string;
  versions: StudioVersion[];
}

export interface StudioField {
  key: string;
  label: string;
  hint?: string;
  placeholder?: string;
  multiline?: boolean;
}

export type StudioResult = { ok: true; id: string } | { ok: false; error: string };

export interface StudioSummary {
  id: string;
  name: string;
  description: string;
  versionCount: number;
  updatedAt: string;
}

export const PROMPT_FIELDS: StudioField[] = [
  { key: "name", label: "Name", placeholder: "Support reply tone" },
  { key: "description", label: "What it is for", placeholder: "Replies to customer tickets" },
  { key: "content", label: "Prompt", multiline: true, placeholder: "You are a friendly support agent..." },
];

export const SKILL_FIELDS: StudioField[] = [
  { key: "name", label: "Name", hint: "Lowercase letters, digits, and hyphens.", placeholder: "code-review" },
  { key: "description", label: "When to use it", placeholder: "Use when reviewing code changes" },
  { key: "instructions", label: "Instructions", multiline: true, placeholder: "When reviewing code: check correctness, style, and edge cases..." },
];

export function latestVersion(item: StudioItem): StudioVersion {
  return item.versions[item.versions.length - 1];
}

export function itemSummary(item: StudioItem): StudioSummary {
  const body = latestVersion(item).body;
  return {
    id: item.id,
    name: body.name ?? "",
    description: body.description ?? "",
    versionCount: item.versions.length,
    updatedAt: item.updatedAt,
  };
}
