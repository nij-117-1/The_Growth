// src/features/learning/learning-tasks/hooks/useGenerateTasks.ts
/**
 * State for the generate page. The form and the pending batch are saved per
 * user on the server, so a reload keeps them. Only the tasks the user keeps are
 * added to the list.
 */
"use client";

import { useCallback, useEffect, useState } from "react";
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

  useEffect(() => {
    let active = true;
    loadLearningTaskDraft().then((result) => {
      if (!active) return;
      if (result.ok) {
        setForm(result.data.form);
        setBatch(result.data.batch);
        setSelected(result.data.batch ? result.data.batch.tasks.map(() => true) : []);
      }
      setReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => {
      void saveDraft({ form, batch });
    }, SAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [ready, form, batch, saveDraft]);

  function update<K extends keyof TaskFormValues>(key: K, value: TaskFormValues[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function generate() {
    setNotice(null);
    setError(null);
    setBusy(true);
    const result = await generateLearningTasks(form);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    if (result.data.tasks.length === 0) {
      setNotice("No tasks came back. Try again.");
      return;
    }
    setBatch(result.data);
    setSelected(result.data.tasks.map(() => true));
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
    const result = await addGeneratedTasks(picks);
    setAdding(false);
    if (!result.ok) {
      setNotice(result.error);
      return;
    }
    setBatch(null);
    setSelected([]);
    onAdded(result.data.message);
  }

  function discardBatch() {
    setBatch(null);
    setSelected([]);
    setNotice(null);
  }

  function reset() {
    setForm(TASK_FORM_DEFAULTS);
    setError(null);
    discardBatch();
  }

  return {
    ready,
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
