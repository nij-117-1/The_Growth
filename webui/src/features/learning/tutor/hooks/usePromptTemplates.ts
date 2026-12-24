// src/features/learning/tutor/hooks/usePromptTemplates.ts
/**
 * Loads the saved persona templates, so picking one fills the persona field at once.
 */
"use client";

import { useCallback, useEffect, useState } from "react";
import type { PromptResponse } from "../types";
import { getAllPromptsAction } from "../actions/prompts";

export function usePromptTemplates() {
  const [prompts, setPrompts] = useState<PromptResponse[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const result = await getAllPromptsAction();
      if (result.ok) setPrompts(result.data);
      else setError(result.error);
    } catch {
      setError("Saved templates could not be loaded. The built-in ones still work.");
    }
  }, []);

  useEffect(() => {
    // Mount-time load; the null prompts value is the intended loading feedback.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  // Templates can be renamed, edited, or deleted in another tab or page. Re-read
  // the list when this tab becomes visible again so the selector stays current.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    window.addEventListener("focus", onVisible);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("focus", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load]);

  return {
    prompts,
    isLoading: prompts === null && !error,
    error,
  };
}
