// src/features/tools/reminders/hooks/useReminderDraft.ts
"use client";

import { useCallback, useEffect, useState } from "react";
import { REMINDER_DRAFT_DEFAULTS, reminderFormKey, restoreDraft, type ReminderDraft } from "../lib/draft";
import type { Reminder } from "../types";

function readSaved(key: string): ReminderDraft {
  try {
    const raw = window.localStorage.getItem(key);
    return restoreDraft(raw ? JSON.parse(raw) : null);
  } catch {
    return REMINDER_DRAFT_DEFAULTS;
  }
}

/**
 * The reminder form. A new reminder's draft is cached in localStorage so an unfinished form
 * survives a reload. Editing a saved reminder never touches that cache. The cache is read when
 * the dialog opens, so server and client markup stay the same.
 */
export function useReminderDraft(owner: string) {
  const formKey = reminderFormKey(owner);
  const [draft, setDraft] = useState<ReminderDraft>(REMINDER_DRAFT_DEFAULTS);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isNew, setIsNew] = useState(false);

  useEffect(() => {
    if (!isNew) return;
    try {
      window.localStorage.setItem(formKey, JSON.stringify(draft));
    } catch {
      // Storage can be full or disabled. The form still works without the cache.
    }
  }, [isNew, draft, formKey]);

  /** Starts a new reminder from the cached draft, with any example values on top. */
  const openNew = useCallback(
    (preset?: Partial<ReminderDraft>) => {
      setDraft({ ...readSaved(formKey), ...preset });
      setEditingId(null);
      setIsNew(true);
    },
    [formKey],
  );

  const openEdit = useCallback((reminder: Reminder) => {
    setIsNew(false);
    setEditingId(reminder.id);
    setDraft(restoreDraft({ ...reminder, every: String(reminder.every) }));
  }, []);

  const update = useCallback(<K extends keyof ReminderDraft>(key: K, value: ReminderDraft[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  }, []);

  const toggleDay = useCallback((day: number) => {
    setDraft((prev) => ({
      ...prev,
      weekdays: prev.weekdays.includes(day) ? prev.weekdays.filter((item) => item !== day) : [...prev.weekdays, day],
    }));
  }, []);

  return { draft, editingId, openNew, openEdit, update, toggleDay };
}

export type ReminderDraftState = ReturnType<typeof useReminderDraft>;
