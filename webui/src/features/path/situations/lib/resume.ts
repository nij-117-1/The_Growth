/** Pure helpers for picking up a saved practice again. Client-safe. */
import { PACK_IDS, type PackId } from "../../types";
import { SCENARIOS, TEAM_SCENARIOS, type Scenario } from "../scenarios";
import type { SavedFeedback } from "../types";

export interface ResumeTarget {
  pack: PackId;
  scenario: Scenario;
}

/**
 * The scenario a saved record came from, found by its title (records keep the title, not the id).
 * Team scenarios have no field, so they open under the pack the person is looking at.
 * Own situations, and any title that no longer matches, return null.
 */
export function scenarioForSaved(item: SavedFeedback, currentPack: PackId): ResumeTarget | null {
  for (const pack of PACK_IDS) {
    const hit = SCENARIOS[pack].find((scenario) => scenario.title === item.title);
    if (hit) return { pack, scenario: hit };
  }
  const team = TEAM_SCENARIOS.find((scenario) => scenario.title === item.title);
  return team ? { pack: currentPack, scenario: team } : null;
}

/** Saved records are kept newest first, so the latest one is the first. */
export function latestSaved(list: readonly SavedFeedback[]): SavedFeedback | null {
  return list[0] ?? null;
}
