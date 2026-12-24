// src/features/learning/projects/hooks/useSavedProjects.ts
/**
 * Client state for the saved-project list, shared by the list page and the
 * generate page. Every change goes through `run`, which handles the error
 * message and the busy flag in one place.
 */
"use client";

import { useMemo, useState, useTransition } from "react";
import { titleKey } from "../lib/title";
import type { SavedProject } from "../types";
import type { Run } from "../components/SavedProjectCard";

export function useSavedProjects(initial: SavedProject[]) {
  const [saved, setSaved] = useState<SavedProject[]>(initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, startSaved] = useTransition();

  const savedKeys = useMemo(() => new Set(saved.map((project) => titleKey(project.title))), [saved]);

  const run: Run = (action, onDone) => {
    setError(null);
    startSaved(async () => {
      try {
        const result = await action();
        if (!result.ok) return setError(result.error);
        setSaved(result.data);
        onDone?.();
      } catch (err) {
        console.error("[useSavedProjects]", err);
        setError("Could not save. Check your connection and try again.");
      }
    });
  };

  return { saved, savedKeys, busy, error, run };
}
