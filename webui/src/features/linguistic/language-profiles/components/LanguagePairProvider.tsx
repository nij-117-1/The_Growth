"use client";

// src/features/linguistic/language-profiles/components/LanguagePairProvider.tsx
/**
 * Passes the learner's chosen language pair from the Linguistic layout to every tool on the client.
 * The layout reads the value on the server, so tools never ask for languages again.
 */
import { createContext, useContext, type ReactNode } from "react";
import { DEFAULT_PROFILE } from "../lib/profiles";
import type { LanguageProfile } from "../types";

export interface LanguagePairValue {
  profile: LanguageProfile;
  /** False until the learner picks a pair. Tools show a "choose first" prompt until then. */
  chosen: boolean;
}

const LanguagePairContext = createContext<LanguagePairValue>({ profile: DEFAULT_PROFILE, chosen: false });

export function LanguagePairProvider({ value, children }: { value: LanguagePairValue; children: ReactNode }) {
  return <LanguagePairContext.Provider value={value}>{children}</LanguagePairContext.Provider>;
}

export function useLanguagePair(): LanguagePairValue {
  return useContext(LanguagePairContext);
}
