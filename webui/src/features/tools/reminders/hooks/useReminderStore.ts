// src/features/tools/reminders/hooks/useReminderStore.ts
"use client";

import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import { addReminderAction, saveRemindersAction } from "../actions";
import { announceAlertsChanged } from "../lib/alerts";
import type { ReminderInput } from "../lib/validate";
import type { Reminder } from "../types";

/** The saved reminder list. Changes are saved to the server at once. */
export function useReminderStore(initial: Reminder[]) {
  const [reminders, setReminders] = useState<Reminder[]>(initial);
  const latest = useRef<Reminder[]>(initial);

  /** Shows the change at once and puts the old list back if the server did not keep it. */
  const persist = useCallback((next: Reminder[]) => {
    const previous = latest.current;
    latest.current = next;
    setReminders(next);
    const undo = (message: string) => {
      if (latest.current === next) {
        latest.current = previous;
        setReminders(previous);
      }
      toast.error(message);
    };
    saveRemindersAction(next)
      .then((result) => {
        if (!result.ok) undo(result.error);
        else announceAlertsChanged();
      })
      .catch(() => undo("Could not save reminders. Check your connection and try again."));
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

  /** Changes one reminder. Its id and creation day stay, so the schedule does not shift. */
  const updateReminder = useCallback(
    (id: string, changes: Partial<Omit<Reminder, "id" | "createdAt">>) => {
      persist(latest.current.map((item) => (item.id === id ? { ...item, ...changes } : item)));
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
      announceAlertsChanged();
      return null;
    } catch {
      return "Could not add the reminder. Check your connection and try again.";
    }
  }, []);

  return { reminders, toggleReminder, removeReminder, updateReminder, addReminder };
}

export type ReminderStore = ReturnType<typeof useReminderStore>;
