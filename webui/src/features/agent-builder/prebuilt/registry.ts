// src/features/agent-builder/prebuilt/registry.ts
/** Every prebuilt agent. Server only: the definitions pull in app data code. */
import { EXPLORE_AGENTS } from "./agents/explore";
import { GENERAL_AGENTS } from "./agents/general";
import { LEARNING_AGENTS } from "./agents/learning";
import { PRODUCTIVITY_AGENTS } from "./agents/productivity";
import { WRITING_AGENTS } from "./agents/writing";
import type { PrebuiltAgent } from "./types";

export const PREBUILT_AGENTS: PrebuiltAgent[] = [...GENERAL_AGENTS, ...LEARNING_AGENTS, ...PRODUCTIVITY_AGENTS, ...EXPLORE_AGENTS, ...WRITING_AGENTS];

export function findPrebuilt(id: string): PrebuiltAgent | undefined {
  return PREBUILT_AGENTS.find((agent) => agent.id === id);
}
