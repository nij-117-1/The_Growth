// src/features/learning/what-to-do-now/hooks/useWhatToDoNow.ts
/**
 * The form and last result, saved per user on the server. Loads once, saves
 * shortly after each change, and runs the request through a server action.
 */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useMasterSubjects } from "@/features/master-subject/hooks/use-master-subjects";
import { getNextActions, loadWhatToDoNowDraft, saveWhatToDoNowDraft } from "../actions";
import { formatDateTime } from "../lib/validate";
import type { ActionResult, WhatToDoNowDraft, WhatToDoNowFormValues, WhatToDoNowResult } from "../types";

const SAVE_DELAY_MS = 300;
const CANCELLED_MESSAGE = "Cancelled. Your inputs are kept.";
const SUBJECT_CHANGED_MESSAGE =
  "Your master subject changed while the plan was being generated, so that result was discarded. Run it again for the current subject.";

const DEFAULTS: WhatToDoNowFormValues = {
  goals: "",
  dateTime: "",
  situation: "",
  extraInfo: "",
};

function hasText(values: WhatToDoNowFormValues): boolean {
  return Object.values(values).some((value) => value.trim() !== "");
}

/** True when two form snapshots hold the same inputs (spaces at the ends are ignored). */
function sameInputs(a: WhatToDoNowFormValues, b: WhatToDoNowFormValues): boolean {
  return (Object.keys(DEFAULTS) as (keyof WhatToDoNowFormValues)[]).every((key) => a[key].trim() === b[key].trim());
}

export function useWhatToDoNow() {
  const [form, setForm] = useState<WhatToDoNowFormValues>(DEFAULTS);
  const [result, setResult] = useState<WhatToDoNowResult | null>(null);
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const { activeId } = useMasterSubjects();
  const loadedSubject = useRef<string | null | undefined>(undefined);
  // The subject as of the latest load. A request compares against it when it returns.
  const subjectRef = useRef<string | null | undefined>(activeId);
  // The in-flight request. Aborting it stops the wait and discards its result.
  const controllerRef = useRef<AbortController | null>(null);
  // Switching tabs unmounts this screen. These let unsaved typing and a finished plan still be saved.
  const mountedRef = useRef(true);
  const unsavedRef = useRef<WhatToDoNowDraft | null>(null);

  // Loads the draft for the active subject. Switching subject resets the form first and stops any
  // request still running for the old subject. A failed load keeps saving off, so a blank form can
  // never overwrite the saved draft. "Try again" reloads and keeps anything the user typed in the meantime.
  useEffect(() => {
    let active = true;
    const switched = loadedSubject.current !== activeId;
    loadedSubject.current = activeId;
    subjectRef.current = activeId;
    if (switched) {
      controllerRef.current?.abort();
      unsavedRef.current = null;
      setReady(false);
      setForm(DEFAULTS);
      setResult(null);
      setSaveError(null);
      setNotice(null);
    }
    loadWhatToDoNowDraft().then((loaded) => {
      if (!active) return;
      if (!loaded.ok) {
        setLoadError(loaded.error);
        return;
      }
      setForm((current) => (switched || !hasText(current) ? loaded.data.form : current));
      setResult(loaded.data.result);
      setLoadError(null);
      setReady(true);
    });
    return () => {
      active = false;
    };
  }, [activeId, loadAttempt]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (unsavedRef.current) void saveWhatToDoNowDraft(unsavedRef.current);
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    unsavedRef.current = { form, result };
    const timer = window.setTimeout(() => {
      unsavedRef.current = null;
      void saveWhatToDoNowDraft({ form, result }).then((saved) => {
        setSaveError(saved.ok ? null : saved.error);
      });
    }, SAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [ready, form, result]);

  const retryLoad = useCallback(() => {
    setLoadError(null);
    setLoadAttempt((count) => count + 1);
  }, []);

  const update = useCallback(<K extends keyof WhatToDoNowFormValues>(key: K, value: WhatToDoNowFormValues[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  }, []);

  const submit = useCallback(async () => {
    const controller = new AbortController();
    controllerRef.current = controller;
    const subjectAtRequest = subjectRef.current;
    const basis = form;
    const done = result?.doNow.filter((item) => item.done).map((item) => item.action) ?? [];
    setPending(true);
    setError(null);
    setNotice(null);

    // The server call cannot be aborted, so the wait is raced against the abort signal.
    const request: Promise<ActionResult<WhatToDoNowResult>> = getNextActions(form, formatDateTime(new Date()), done).catch(
      () => ({ ok: false, error: "Could not reach the server. Your inputs are kept, so try again." }),
    );
    const cancelled = new Promise<null>((resolve) => {
      controller.signal.addEventListener("abort", () => resolve(null), { once: true });
    });
    const response = await Promise.race([request, cancelled]);

    if (controllerRef.current !== controller) return false;
    controllerRef.current = null;
    setPending(false);

    if (subjectRef.current !== subjectAtRequest) {
      setError(SUBJECT_CHANGED_MESSAGE);
      return false;
    }
    if (response === null || controller.signal.aborted) {
      setNotice(CANCELLED_MESSAGE);
      return false;
    }
    if (!response.ok) {
      setError(response.error);
      return false;
    }
    const next = { ...response.data, generatedAt: new Date().toISOString(), basis };
    if (!mountedRef.current) void saveWhatToDoNowDraft({ form: basis, result: next });
    setResult(next);
    return true;
  }, [form, result]);

  const cancel = useCallback(() => {
    controllerRef.current?.abort();
  }, []);

  const toggleDone = useCallback((index: number) => {
    setResult((current) => {
      if (!current) return current;
      const doNow = current.doNow.map((item, i) => (i === index ? { ...item, done: !item.done } : item));
      return { ...current, doNow };
    });
  }, []);

  const reset = useCallback(() => {
    setForm(DEFAULTS);
    setResult(null);
    setError(null);
    setNotice(null);
  }, []);

  // True when the form has changed since the plan was generated. Plans saved before the basis was stored are never stale.
  const resultStale = result?.basis ? !sameInputs(result.basis, form) : false;

  return {
    form,
    result,
    resultStale,
    pending,
    error,
    notice,
    ready,
    loadError,
    saveError,
    update,
    submit,
    cancel,
    toggleDone,
    reset,
    retryLoad,
  };
}

export type WhatToDoNowState = ReturnType<typeof useWhatToDoNow>;
