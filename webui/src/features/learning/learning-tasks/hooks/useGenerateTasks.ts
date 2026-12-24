// src/features/learning/learning-tasks/hooks/useGenerateTasks.ts
/**
 * State for the generate page. The form and the pending batch are saved per
 * user on the server, so a reload keeps them. Only the tasks the user keeps are
 * added to the list.
 */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { addGeneratedTasks, generateLearningTasks, loadLearningTaskDraft, saveLearningTaskDraft } from "../actions";
import { pickTasks, TASK_FORM_DEFAULTS } from "../lib/learning-tasks";
import type { GenerateDraft, GuideTaskResult, TaskFormValues } from "../types";

const SAVE_DELAY_MS = 500;

/** Result of the last draft save. "failed" stays until a later save succeeds. */
export type DraftSaveStatus = { kind: "idle" } | { kind: "saving" } | { kind: "saved" } | { kind: "failed"; reason: string };

export function useGenerateTasks(onAdded: (message: string) => void) {
  const [form, setForm] = useState<TaskFormValues>(TASK_FORM_DEFAULTS);
  const [batch, setBatch] = useState<GuideTaskResult | null>(null);
  const [selected, setSelected] = useState<boolean[]>([]);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(false);
  const [draftSave, setDraftSave] = useState<DraftSaveStatus>({ kind: "idle" });

  /** Saves the draft and reports the outcome. A failure is shown, never dropped silently. */
  const saveDraft = useCallback(async (draft: GenerateDraft) => {
    setDraftSave({ kind: "saving" });
    try {
      const result = await saveLearningTaskDraft(draft);
      setDraftSave(result.ok ? { kind: "saved" } : { kind: "failed", reason: result.error });
    } catch {
      setDraftSave({ kind: "failed", reason: "Network error." });
    }
  }, []);

  const [loadFailed, setLoadFailed] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  /** A change the user made that is not saved yet. Loading alone never writes the draft. */
  const unsaved = useRef<GenerateDraft | null>(null);
  const dirty = useRef(false);

  useEffect(() => {
    let active = true;
    loadLearningTaskDraft()
      .catch(() => ({ ok: false as const }))
      .then((result) => {
        if (!active) return;
        // After a failed load the form stays locked, so an empty form cannot replace the saved draft.
        setLoadFailed(!result.ok);
        if (!result.ok) return;
        setForm(result.data.form);
        setBatch(result.data.batch);
        setSelected(result.data.batch ? result.data.batch.tasks.map(() => true) : []);
        setReady(true);
      });
    return () => {
      active = false;
    };
  }, [loadAttempt]);

  useEffect(() => {
    if (!ready || !dirty.current) return;
    unsaved.current = { form, batch };
    const timer = window.setTimeout(() => {
      unsaved.current = null;
      void saveDraft({ form, batch });
    }, SAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [ready, form, batch, saveDraft]);

  // Leaving the page inside the save delay must not drop the last edit.
  useEffect(
    () => () => {
      if (unsaved.current) void saveLearningTaskDraft(unsaved.current);
    },
    [],
  );

  function update<K extends keyof TaskFormValues>(key: K, value: TaskFormValues[K]) {
    dirty.current = true;
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function generate() {
    setNotice(null);
    setError(null);
    setBusy(true);
    try {
      const result = await generateLearningTasks(form);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      if (result.data.tasks.length === 0) {
        setNotice("No tasks came back. Try again.");
        return;
      }
      dirty.current = true;
      setBatch(result.data);
      setSelected(result.data.tasks.map(() => true));
    } catch {
      setError("Could not generate tasks. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  function toggleSelected(index: number) {
    setSelected((current) => current.map((on, i) => (i === index ? !on : on)));
  }

  function setAllSelected(value: boolean) {
    setSelected((current) => current.map(() => value));
  }

  async function addSelected() {
    if (!batch) return;
    const picks = pickTasks(batch.tasks, selected);
    if (picks.length === 0) return;
    setAdding(true);
    setNotice(null);
    try {
      const result = await addGeneratedTasks(picks);
      if (!result.ok) {
        setNotice(result.error);
        return;
      }
      setBatch(null);
      setSelected([]);
      // Clear the saved batch before leaving, or it comes back on the next visit.
      unsaved.current = null;
      await saveDraft({ form, batch: null });
      onAdded(result.data.message);
    } catch {
      setNotice("Could not add the tasks. Check your connection and try again.");
    } finally {
      setAdding(false);
    }
  }

  function discardBatch() {
    dirty.current = true;
    setBatch(null);
    setSelected([]);
    setNotice(null);
  }

  function reset() {
    dirty.current = true;
    setForm(TASK_FORM_DEFAULTS);
    setError(null);
    discardBatch();
  }

  return {
    ready,
    loadFailed,
    retryLoad: () => {
      setLoadFailed(false);
      setLoadAttempt((n) => n + 1);
    },
    form,
    batch,
    selected,
    selectedCount: selected.filter(Boolean).length,
    notice,
    error,
    draftSave,
    retryDraftSave: () => void saveDraft({ form, batch }),
    busy,
    adding,
    update,
    generate,
    toggleSelected,
    setAllSelected,
    addSelected,
    discardBatch,
    reset,
  };
}

export type GenerateTasksState = ReturnType<typeof useGenerateTasks>;
