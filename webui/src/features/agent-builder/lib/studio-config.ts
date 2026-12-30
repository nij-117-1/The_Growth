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

export type StudioKind = "prompt" | "skill";

/** A ready-made starting point. Choosing one fills the form; nothing is saved until Create. */
export interface StudioExample {
  title: string;
  summary: string;
  body: StudioBody;
}

export const SKILL_EXAMPLES: StudioExample[] = [
  {
    title: "Summarise meeting notes",
    summary: "A short summary with decisions, owners and dates.",
    body: {
      name: "summarise-meeting-notes",
      description: "Use when turning meeting notes into a short summary",
      instructions:
        "1. Read the whole note before you write anything.\n2. List each decision, its owner, and any date.\n3. Keep the summary under 150 words.\n4. Flag anything unclear as a question instead of guessing.",
    },
  },
  {
    title: "Check a draft for plain language",
    summary: "Finds long sentences and jargon, then suggests simpler words.",
    body: {
      name: "plain-language-check",
      description: "Use when a draft must be easy to read",
      instructions:
        "1. Mark sentences longer than 25 words.\n2. Replace jargon with everyday words.\n3. Keep the meaning and never add facts.\n4. Give the list of changes first, then the revised text.",
    },
  },
];

export const PROMPT_EXAMPLES: StudioExample[] = [
  {
    title: "Friendly support reply",
    summary: "A calm, short reply to a customer message.",
    body: {
      name: "Friendly support reply",
      description: "Replies to customer messages",
      content:
        "You are a warm, concise support agent. Thank the customer, answer in two or three short sentences, and offer one clear next step.",
    },
  },
  {
    title: "Weekly progress note",
    summary: "A short update on what was done and what comes next.",
    body: {
      name: "Weekly progress note",
      description: "Summarises a week of work for a manager",
      content:
        "Write a progress note with three headings: Done, Next, Blocked. Use short bullet points and keep each bullet under 15 words.",
    },
  },
];

/**
 * The line under the editor's title. Saying why Save is off (no changes yet) is
 * clearer than a disabled button with no reason.
 */
export function saveSummary(changed: boolean, nextVersion: number): string {
  if (!changed) return `No changes yet. Edit a field to save version ${nextVersion}.`;
  return `Saving adds version ${nextVersion}. Earlier versions stay in the history.`;
}

/** Names of the fields whose text differs between two versions, in field order. */
export function changedFields(before: StudioBody, after: StudioBody, fields: StudioField[]): string[] {
  return fields.filter((field) => (before[field.key] ?? "") !== (after[field.key] ?? "")).map((field) => field.label);
}

/**
 * The text to copy for a saved version. A skill becomes a SKILL.md file: a YAML front
 * matter block, then the instructions. JSON quoting keeps odd characters valid YAML.
 */
export function studioExportText(kind: StudioKind, body: StudioBody): string {
  if (kind === "prompt") return body.content ?? "";
  return `---\nname: ${JSON.stringify(body.name ?? "")}\ndescription: ${JSON.stringify(body.description ?? "")}\n---\n\n${body.instructions ?? ""}\n`;
}
