// src/features/agent-builder/lib/prebuilt-store.ts
/**
 * Which prebuilt agents each user has on, and the model and system prompt they chose for them. Server only.
 *
 * Every ready-made agent starts on. A user who switches one off has its id saved in `off`.
 * Skill coaches are made per skill and start off, so they are saved in `enabled` when switched on.
 */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { coachSubjectId } from "../lib/coach-id";
import { isReplaced } from "./replaced-agents";
import type { AgentEdits } from "./agent-edits";
import { ALWAYS_ON_IDS } from "../prebuilt/types";
import { PREBUILT_AGENTS } from "../prebuilt/registry";

const NAMESPACE = "agent-builder.prebuilt";

interface State {
  /** Switched on by the user: skill coaches, and anything saved before agents started on. */
  enabled: string[];
  /** Switched off by the user, from the agents that start on. */
  off: string[];
}

/** The ready-made agents that start on. Coaches are not in the registry and are left out. */
function startsOn(): string[] {
  return PREBUILT_AGENTS.map((agent) => agent.id).filter((id) => !coachSubjectId(id));
}

function readList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

export async function enabledPrebuiltIds(username: string): Promise<Set<string>> {
  const state = await readUserData<Partial<State>>(username, NAMESPACE, {});
  const off = new Set(readList(state.off));
  const on = [...ALWAYS_ON_IDS, ...startsOn().filter((id) => !off.has(id)), ...readList(state.enabled)];
  // A replaced agent is never on, whatever was saved before it was merged.
  return new Set(on.filter((id) => !isReplaced(id)));
}

export async function setPrebuiltEnabled(username: string, id: string, enabled: boolean): Promise<void> {
  await updateUserData<Partial<State>>(username, NAMESPACE, {}, (current) => {
    const on = new Set(readList(current.enabled));
    const off = new Set(readList(current.off));
    if (startsOn().includes(id)) {
      if (enabled) off.delete(id);
      else {
        on.delete(id);
        off.add(id);
      }
    } else if (enabled) {
      on.add(id);
    } else {
      on.delete(id);
    }
    return { enabled: [...on], off: [...off] };
  });
}

const SETTINGS = "agent-builder.prebuilt-settings";

export interface PrebuiltSettings {
  /** Empty follows the Chat page's model. */
  profileId: string;
  /** Empty keeps the app's own system prompt. */
  instructions: string;
  updatedAt: string;
  /** Their other changes, already cleaned when saved. */
  edits?: AgentEdits;
}

function normalizeSettings(value: unknown): PrebuiltSettings {
  const raw = (value && typeof value === "object" ? value : {}) as Partial<Record<keyof PrebuiltSettings, unknown>>;
  const text = (field: unknown) => (typeof field === "string" ? field : "");
  const edits = (value as Partial<PrebuiltSettings> | null)?.edits;
  return {
    profileId: text(raw.profileId),
    instructions: text(raw.instructions),
    updatedAt: text(raw.updatedAt),
    ...(edits && typeof edits === "object" ? { edits } : {}),
  };
}

export async function prebuiltSettings(username: string, id: string): Promise<PrebuiltSettings> {
  return normalizeSettings((await readUserData<Record<string, unknown>>(username, SETTINGS, {}))[id]);
}

/** Every agent's edits, for lists. */
export async function allPrebuiltEdits(username: string): Promise<Record<string, AgentEdits>> {
  const stored = await readUserData<Record<string, unknown>>(username, SETTINGS, {});
  return Object.fromEntries(Object.entries(stored).flatMap(([id, value]) => {
    const { edits } = normalizeSettings(value);
    return edits ? [[id, edits] as const] : [];
  }));
}

export async function setPrebuiltSettings(username: string, id: string, settings: PrebuiltSettings): Promise<void> {
  await updateUserData<Record<string, unknown>>(username, SETTINGS, {}, (current) => ({ ...current, [id]: settings }));
}
