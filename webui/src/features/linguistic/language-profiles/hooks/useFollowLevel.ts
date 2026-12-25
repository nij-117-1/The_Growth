/**
 * Makes a tool's level control follow the learner's saved level. It applies the level once each
 * time the saved level changes, so a different level picked inside a tool stays picked.
 */
"use client";

import { useEffect, useRef } from "react";
import { useLanguagePair } from "../components/LanguagePairProvider";
import type { Level } from "../types";

export function useFollowLevel(toolKey: string, ready: boolean, apply: (level: Level) => void) {
  const level = useLanguagePair().profile.level;
  const applyRef = useRef(apply);
  useEffect(() => {
    applyRef.current = apply;
  });

  // Declare this after the tool's saved-draft hook, so the draft is restored first.
  useEffect(() => {
    if (!ready || !level) return;
    const marker = `linguistic.level-applied.${toolKey}`;
    try {
      if (window.localStorage.getItem(marker) === level) return;
      window.localStorage.setItem(marker, level);
    } catch {
      // Without storage the saved level is applied on each visit.
    }
    applyRef.current(level);
  }, [toolKey, ready, level]);
}
