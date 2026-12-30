// src/features/learning/challenges/hooks/useChallengeGiver.ts
/**
 * The Challenge Giver form and last result, saved per user on the server. A new
 * batch keeps the challenges the user ticked and drops the rest.
 */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useMasterSubjects } from "@/features/master-subject/hooks/use-master-subjects";
import { checkChallengeAnswer, giveChallenges, loadChallengeDraft, saveChallengeDraft } from "../actions";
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

const LOAD_FAILED = "Your saved challenges could not be loaded, so nothing will be saved. Reload the page to try again.";
const REQUEST_FAILED = "The request did not reach the server. Check your connection and try again.";

/** Index alone can point at another challenge after a new batch, so match on the content. */
const idOf = (challenge: Challenge) => `${challenge.title}\n${challenge.prompt}`;

const keyOf = (challenge: Challenge) => challenge.title.trim().toLowerCase();

export function useChallengeGiver() {
  const [form, setForm] = useState<ChallengeFormValues>(DEFAULTS);
  const [result, setResult] = useState<ChallengeResult | null>(null);
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [checkError, setCheckError] = useState<{ id: string; message: string } | null>(null);
  const { activeId, loaded: subjectsLoaded } = useMasterSubjects();
  // Replies that arrive after a subject switch or a reset belong to the old draft and are dropped.
  const generation = useRef(0);

  // Loads the draft for the active subject. Switching subject resets the form first, and saving
  // waits until the new draft has loaded, so one subject's form is never saved under another.
  useEffect(() => {
    let active = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReady(false);
    setForm(DEFAULTS);
    setResult(null);
    setError(null);
    setLoadError(null);
    setPending(false);
    setCheckingId(null);
    setCheckError(null);
    generation.current += 1;
    // Saving starts only after a successful load, so a failed load never overwrites the stored draft.
    loadChallengeDraft()
      .then((loaded) => {
        if (!active) return;
        if (!loaded.ok) return setLoadError(LOAD_FAILED);
        setForm(loaded.data.form);
        setResult(loaded.data.result);
        setReady(true);
      })
      .catch(() => {
        if (active) setLoadError(LOAD_FAILED);
      });
    return () => {
      active = false;
    };
  }, [activeId]);

  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => {
      void saveChallengeDraft({ form, result })
        .then((saved) => setSaveError(saved.ok ? null : saved.error))
        .catch(() => setSaveError("Could not save your changes. Check your connection."));
    }, SAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [ready, form, result]);

  const update = useCallback(<K extends keyof ChallengeFormValues>(key: K, value: ChallengeFormValues[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  }, []);

  /**
   * Generates a batch. `overrides` changes the run's values (for example a harder level) and
   * also shows them in the form, so the learner sees what the batch was made for.
   * Resolves true when a new result was saved.
   */
  const give = useCallback(
    async (overrides?: Partial<ChallengeFormValues>): Promise<boolean> => {
      const values: ChallengeFormValues = { ...form, ...overrides };
      const run = generation.current;
      setPending(true);
      setError(null);
      if (overrides) setForm(values);
      const response = await giveChallenges(values).catch(() => ({ ok: false as const, error: REQUEST_FAILED }));
      if (run !== generation.current) return false;
      setPending(false);
      if (!response.ok) {
        setError(response.error);
        return false;
      }
      const next = response.data;
      const stamped = next.challenges.map((challenge) => ({
        ...challenge,
        challengeType: values.challengeType,
        skillLevel: values.skillLevel,
      }));
      setResult((prev) => ({ ...next, challenges: mergeKept(prev?.challenges ?? [], stamped, keyOf) }));
      return true;
    },
    [form],
  );

  const patchById = useCallback((id: string, patch: Partial<Challenge>) => {
    setResult((prev) =>
      prev && {
        ...prev,
        challenges: prev.challenges.map((challenge) => (idOf(challenge) === id ? { ...challenge, ...patch } : challenge)),
      },
    );
  }, []);

  /** An answered challenge is kept, so finding new ones never throws the learner's work away. */
  const setAnswer = useCallback((index: number, answer: string) => {
    setResult((prev) =>
      prev && {
        ...prev,
        challenges: prev.challenges.map((challenge, i) =>
          i === index ? { ...challenge, answer, kept: challenge.kept || answer.trim() !== "" } : challenge,
        ),
      },
    );
  }, []);

  const checkAnswer = useCallback(
    async (challenge: Challenge) => {
      const id = idOf(challenge);
      const run = generation.current;
      setCheckingId(id);
      setCheckError(null);
      const response = await checkChallengeAnswer({
        topic: form.topic,
        prompt: challenge.prompt || challenge.title,
        successCriteria: challenge.successCriteria,
        answer: challenge.answer,
      }).catch(() => ({ ok: false as const, error: REQUEST_FAILED }));
      if (run !== generation.current) return;
      setCheckingId(null);
      if (!response.ok) return setCheckError({ id, message: response.error });
      patchById(id, { feedback: response.data, kept: true, ...(response.data.passed ? { done: true } : {}) });
    },
    [form.topic, patchById],
  );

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
    generation.current += 1;
    setPending(false);
    setCheckingId(null);
    setCheckError(null);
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
    loadError,
    /** True once the skill list has loaded and no skill is active, so nothing can be saved. */
    noSkill: subjectsLoaded && !activeId,
    checkingId,
    checkError,
    idOf,
    setAnswer,
    checkAnswer,
    keptCount: keptCount(result?.challenges ?? []),
    update,
    give,
    toggleKept,
    updateChallenge,
    reset,
  };
}

export type ChallengeGiverState = ReturnType<typeof useChallengeGiver>;
