// src/features/tools/reminders/hooks/useReminderStore.ts
"use client";

import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import { addReminderAction, saveRemindersAction } from "../actions";
import type { ReminderInput } from "../lib/validate";
import type { Reminder } from "../types";

/** The saved reminder list. Changes are saved to the server at once. */
export function useReminderStore(initial: Reminder[]) {
  const [reminders, setReminders] = useState<Reminder[]>(initial);
  const latest = useRef<Reminder[]>(initial);

  const persist = useCallback((next: Reminder[]) => {
    latest.current = next;
    setReminders(next);
    saveRemindersAction(next)
      .then((result) => {
        if (!result.ok) toast.error(result.error);
      })
      .catch(() => toast.error("Could not save reminders. Check your connection and try again."));
  }, []);

  const toggleReminder = useCallback(
    (id: string) => {
      persist(latest.current.map((item) => (item.id === id ? { ...item, enabled: !item.enabled } : item)));
    },
    [persist],
  );

  const removeReminder = useCallback(
    (id: string) => {
      persist(latest.current.filter((item) => item.id !== id));
    },
    [persist],
  );

  /** Adds a reminder on the server. Returns an error message, or null on success. */
  const addReminder = useCallback(async (input: ReminderInput): Promise<string | null> => {
    try {
      const result = await addReminderAction(input);
      if (!result.ok) return result.error;
      latest.current = result.data;
      setReminders(result.data);
      return null;
    } catch {
      return "Could not add the reminder. Check your connection and try again.";
    }
  }, []);

  return { reminders, toggleReminder, removeReminder, addReminder };
}

export type ReminderStore = ReturnType<typeof useReminderStore>;
