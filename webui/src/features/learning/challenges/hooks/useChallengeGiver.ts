// src/features/learning/challenges/hooks/useChallengeGiver.ts
/**
 * The Challenge Giver form and last result, saved per user on the server. A new
 * batch keeps the challenges the user ticked and drops the rest.
 */
"use client";

import { useCallback, useEffect, useState } from "react";
import { useMasterSubjects } from "@/features/master-subject/hooks/use-master-subjects";
import { giveChallenges, loadChallengeDraft, saveChallengeDraft } from "../actions";
import { keptCount, mergeKept } from "../lib/kept";
import { DEFAULT_CHALLENGES } from "../lib/validate";
import type { Challenge, ChallengeFormValues, ChallengeResult } from "../types";

const SAVE_DELAY_MS = 300;

const DEFAULTS: ChallengeFormValues = {
  topic: "",
  challengeType: "solve",
  skillLevel: "beginner",
  timeMinutes: 30,
  numChallenges: DEFAULT_CHALLENGES,
  instructions: "",
};

const keyOf = (challenge: Challenge) => challenge.title.trim().toLowerCase();

export function useChallengeGiver() {
  const [form, setForm] = useState<ChallengeFormValues>(DEFAULTS);
  const [result, setResult] = useState<ChallengeResult | null>(null);
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const { activeId } = useMasterSubjects();

  // Loads the draft for the active subject. Switching subject resets the form first, and saving
  // waits until the new draft has loaded, so one subject's form is never saved under another.
  useEffect(() => {
    let active = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReady(false);
    setForm(DEFAULTS);
    setResult(null);
    loadChallengeDraft().then((loaded) => {
      if (!active) return;
      if (loaded.ok) {
        setForm(loaded.data.form);
        setResult(loaded.data.result);
      }
      setReady(true);
    });
    return () => {
      active = false;
    };
  }, [activeId]);

  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => {
      void saveChallengeDraft({ form, result }).then((saved) => setSaveError(saved.ok ? null : saved.error));
    }, SAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [ready, form, result]);

  const update = useCallback(<K extends keyof ChallengeFormValues>(key: K, value: ChallengeFormValues[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  }, []);

  /** Generates a batch. Resolves true when a new result was saved. */
  const give = useCallback(async (): Promise<boolean> => {
    setPending(true);
    setError(null);
    const response = await giveChallenges(form);
    setPending(false);
    if (!response.ok) {
      setError(response.error);
      return false;
    }
    const next = response.data;
    setResult((prev) => ({ ...next, challenges: mergeKept(prev?.challenges ?? [], next.challenges, keyOf) }));
    return true;
  }, [form]);

  const toggleKept = useCallback((index: number) => {
    setResult((prev) =>
      prev && {
        ...prev,
        challenges: prev.challenges.map((challenge, i) => (i === index ? { ...challenge, kept: !challenge.kept } : challenge)),
      },
    );
  }, []);

  /** Sets progress fields (done, minutesSpent) on one challenge. Saved with the draft. */
  const updateChallenge = useCallback((index: number, patch: Partial<Pick<Challenge, "done" | "minutesSpent">>) => {
    setResult((prev) =>
      prev && {
        ...prev,
        challenges: prev.challenges.map((challenge, i) => (i === index ? { ...challenge, ...patch } : challenge)),
      },
    );
  }, []);

  const reset = useCallback(() => {
    setForm(DEFAULTS);
    setResult(null);
    setError(null);
  }, []);

  return {
    form,
    result,
    ready,
    pending,
    error,
    saveError,
    keptCount: keptCount(result?.challenges ?? []),
    update,
    give,
    toggleKept,
    updateChallenge,
    reset,
  };
}

export type ChallengeGiverState = ReturnType<typeof useChallengeGiver>;
