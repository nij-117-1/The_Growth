/**
 * One user's changes to a ready-made agent: its name, description, example prompts, chat form,
 * follow-up buttons, canvas, key concepts and tools. Anything left out keeps the app's value, so app updates still arrive. Pure.
 */
import type { ChatSettingField, FollowUp } from "../prebuilt/types";
import { agentForm, cleanAgentForm, type FormField } from "./start-form";
import { MAX_CARD_TOOLS, parseCardDefinition, type CardDefinition } from "./custom-cards";

export const EDIT_LIMITS = { name: 60, description: 200, starter: 300, starters: 4, followUps: 6, followUpLabel: 40 } as const;

/** Follow-up buttons from a form or a request: trimmed, without empty or repeated ones. */
export function cleanFollowUps(value: unknown): FollowUp[] {
  if (!Array.isArray(value)) return [];
  const cut = (item: unknown, max: number) => (typeof item === "string" ? item.trim().slice(0, max) : "");
  return value
    .flatMap((item) => {
      const row = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
      const label = cut(row.label, EDIT_LIMITS.followUpLabel);
      const message = cut(row.message, EDIT_LIMITS.starter);
      // A half-filled row uses the one text for both.
      return label || message ? [{ label: label || message.slice(0, EDIT_LIMITS.followUpLabel), message: message || label }] : [];
    })
    .filter((item, index, all) => all.findIndex((other) => other.label === item.label) === index)
    .slice(0, EDIT_LIMITS.followUps);
}

export interface AgentEdits {
  name?: string;
  description?: string;
  starters?: string[];
  canvas?: boolean;
  keyConcepts?: boolean;
  diagram?: boolean;
  followUps?: FollowUp[];
  /** Replaces both the app's start form and its chat settings. Empty for no form. */
  form?: FormField[];
  /** Hides the follow-up buttons without losing the list. */
  followUpsOff?: boolean;
  /** Card schemas of the user's own, shown like a saved agent's custom cards. */
  custom?: CardDefinition[];
  /** Its own tools that are switched off. */
  off?: string[];
  /** Cards and other agents' tools that are added. */
  added?: string[];
}

/** What the edits change. Every ready-made agent has these. */
export interface Editable {
  name: string;
  description: string;
  starters: string[];
  canvas?: boolean;
  keyConcepts?: boolean;
  diagram?: boolean;
  followUps?: FollowUp[];
  form?: FormField[];
}

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const names = (value: unknown) =>
  Array.isArray(value) ? [...new Set(value.filter((item): item is string => typeof item === "string" && /^[a-z0-9_]{1,64}$/.test(item)))].slice(0, 60) : [];

/** Stored or submitted data as safe edits, keeping only what differs from the app's agent. */
export function cleanEdits(raw: unknown, original: Editable & { settings?: ChatSettingField[] }, ownTools: readonly string[]): AgentEdits {
  const input = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const edits: AgentEdits = {};
  const name = text(input.name, EDIT_LIMITS.name);
  if (name && name !== original.name) edits.name = name;
  const description = text(input.description, EDIT_LIMITS.description);
  if (description && description !== original.description) edits.description = description;
  if (Array.isArray(input.starters)) {
    const starters = input.starters.map((item) => text(item, EDIT_LIMITS.starter)).filter(Boolean).slice(0, EDIT_LIMITS.starters);
    if (JSON.stringify(starters) !== JSON.stringify(original.starters)) edits.starters = starters;
  }
  for (const key of ["canvas", "keyConcepts", "diagram"] as const) {
    if (typeof input[key] === "boolean" && input[key] !== (original[key] ?? false)) edits[key] = input[key];
  }
  if (Array.isArray(input.form)) {
    const form = cleanAgentForm(input.form);
    if (JSON.stringify(form) !== JSON.stringify(cleanAgentForm(agentForm(original)))) edits.form = form;
  }
  if (Array.isArray(input.followUps)) {
    const followUps = cleanFollowUps(input.followUps);
    if (JSON.stringify(followUps) !== JSON.stringify(original.followUps ?? [])) edits.followUps = followUps;
  }
  if (input.followUpsOff === true && (edits.followUps ?? original.followUps ?? []).length) edits.followUpsOff = true;
  const off = names(input.off).filter((tool) => ownTools.includes(tool));
  if (off.length) edits.off = off;
  const added = names(input.added).filter((tool) => !ownTools.includes(tool));
  if (added.length) edits.added = added;
  // Checked again here: an entry that is not a valid card is left out.
  const custom = (Array.isArray(input.custom) ? input.custom : []).slice(0, MAX_CARD_TOOLS).flatMap((item) => {
    const card = parseCardDefinition(JSON.stringify(item) ?? "");
    return typeof card === "string" ? [] : [card];
  });
  if (custom.length) edits.custom = custom.filter((card, index) => custom.findIndex((other) => other.name === card.name) === index);
  return edits;
}

/** Added to the system prompt, which may name tools that changed. Empty when the tools did not. */
export function toolNote(edits: AgentEdits): string {
  const lines = [
    edits.off?.length ? `- The user switched these tools off. Do not mention or call them: ${edits.off.join(", ")}.` : "",
    edits.added?.length ? `- The user added these tools. Use them when they fit: ${edits.added.join(", ")}.` : "",
    edits.added?.some((tool) => tool.startsWith("show_")) ? "- After showing a card, do not repeat its content in your text." : "",
  ].filter(Boolean);
  return lines.length ? `\n\n## Your tools\n${lines.join("\n")}` : "";
}
