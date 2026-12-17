// src/features/learning/what-to-do-now/hooks/useWhatToDoNow.ts
/**
 * The form and last result, saved per user on the server. Loads once, saves
 * shortly after each change, and runs the request through a server action.
 */
"use client";

import { useCallback, useEffect, useState } from "react";
import { useMasterSubjects } from "@/features/master-subject/hooks/use-master-subjects";
import { getNextActions, loadWhatToDoNowDraft, saveWhatToDoNowDraft } from "../actions";
import { formatDateTime } from "../lib/validate";
import type { WhatToDoNowFormValues, WhatToDoNowResult } from "../types";

const SAVE_DELAY_MS = 300;

const DEFAULTS: WhatToDoNowFormValues = {
  goals: "",
  dateTime: "",
  situation: "",
  extraInfo: "",
};

export function useWhatToDoNow() {
  const [form, setForm] = useState<WhatToDoNowFormValues>(DEFAULTS);
  const [result, setResult] = useState<WhatToDoNowResult | null>(null);
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { activeId } = useMasterSubjects();

  // Loads the draft for the active subject. Switching subject resets the form first, and saving
  // waits until the new draft has loaded, so one subject's form is never saved under another.
  useEffect(() => {
    let active = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReady(false);
    setForm(DEFAULTS);
    setResult(null);
    loadWhatToDoNowDraft().then((loaded) => {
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
      void saveWhatToDoNowDraft({ form, result });
    }, SAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [ready, form, result]);

  const update = useCallback(<K extends keyof WhatToDoNowFormValues>(key: K, value: WhatToDoNowFormValues[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  }, []);

  const submit = useCallback(async () => {
    setPending(true);
    setError(null);
    const response = await getNextActions(form, formatDateTime(new Date()));
    setPending(false);
    if (response.ok) setResult(response.data);
    else setError(response.error);
    return response.ok;
  }, [form]);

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
  }, []);

  return { form, result, pending, error, ready, update, submit, toggleDone, reset };
}

export type WhatToDoNowState = ReturnType<typeof useWhatToDoNow>;
