"use client";
/** Saving for the dedicated Create screens, through the shared gym actions. */
import { useState, useTransition } from "react";
import { coachAction, saveAttemptAction } from "../../actions";
import { noteCreateSaveAction } from "../actions";
import type { Attempt } from "../../types";
import { useStoredText } from "../../components/useStoredText";

export function useSaveAttempt(exerciseId: string) {
  // Kept with the draft, so saving again updates the same entry instead of adding a copy.
  const [savedId, setSavedId] = useStoredText(`gym.create.saved.${exerciseId}`);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [pending, startTransition] = useTransition();

  const save = (prompt: string, response: string, useAi: boolean, counts?: { ideas: number; kinds: number }) => {
    setError("");
    setBusy(useAi ? "Reading your idea…" : "Saving…");
    startTransition(async () => {
      try {
        const input = { id: savedId || undefined, exerciseId, field: "", prompt, response };
        const result = useAi ? await coachAction(input, null) : await saveAttemptAction(input);
        if (!result.ok) return setError(result.error);
        setSavedId(result.data.id);
        setAttempt(result.data);
        await noteCreateSaveAction({ attemptId: result.data.id, ...counts });
      } catch {
        setError("Something went wrong. Your text is kept. Try again.");
      }
    });
  };

  const reset = () => {
    setSavedId("");
    setAttempt(null);
    setError("");
  };

  return { attempt, error, busy, pending, save, reset };
}
