"use client";

// src/features/master-subject/components/active-skill.tsx
/** The active skill's id, so <AreaShell> can restart a page when the skill changes. */
import { createContext, useContext } from "react";

const ActiveSkillContext = createContext<string | null>(null);

export const ActiveSkillProvider = ActiveSkillContext.Provider;

export function useActiveSkillId(): string | null {
  return useContext(ActiveSkillContext);
}
