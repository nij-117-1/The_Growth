/** Pure rules for the Quest switches. */
import type { QuestSettings } from "../types";

/** Reads a stored choice. Older files only saved `view: "quest"`. Everything is off by default. */
export function toQuestSettings(value: unknown): QuestSettings {
  const raw = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  return {
    system: typeof raw.system === "boolean" ? raw.system : raw.view === "quest",
    ui: raw.ui === true,
  };
}

/** The look needs both switches. The `ui` choice is kept while the system is off. */
export const questLook = ({ system, ui }: QuestSettings) => system && ui;
