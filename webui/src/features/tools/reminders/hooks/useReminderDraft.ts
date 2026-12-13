// src/features/tools/reminders/hooks/useReminderDraft.ts
"use client";

import { useCallback, useEffect, useState } from "react";
import { REMINDER_DRAFT_DEFAULTS, REMINDER_FORM_KEY, restoreDraft, type ReminderDraft } from "../lib/draft";

/**
 * The add-reminder form draft. It is kept in localStorage as a UI cache only, so an unfinished
 * form survives a reload. Saved reminders live on the server.
 */
export function useReminderDraft() {
  const [draft, setDraft] = useState<ReminderDraft>(REMINDER_DRAFT_DEFAULTS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(REMINDER_FORM_KEY);
      setDraft(restoreDraft(raw ? JSON.parse(raw) : null));
    } catch {
      setDraft(REMINDER_DRAFT_DEFAULTS);
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(REMINDER_FORM_KEY, JSON.stringify(draft));
    } catch {
      // Storage can be full or disabled. The form still works without the cache.
    }
  }, [loaded, draft]);

  const update = useCallback(<K extends keyof ReminderDraft>(key: K, value: ReminderDraft[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  }, []);

  const toggleDay = useCallback((day: number) => {
    setDraft((prev) => ({
      ...prev,
      weekdays: prev.weekdays.includes(day) ? prev.weekdays.filter((item) => item !== day) : [...prev.weekdays, day],
    }));
  }, []);

  const reset = useCallback(() => setDraft(REMINDER_DRAFT_DEFAULTS), []);

  return { draft, loaded, update, toggleDay, reset };
}

export type ReminderDraftState = ReturnType<typeof useReminderDraft>;
