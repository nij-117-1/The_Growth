// src/features/tools/reminders/hooks/useReminderStore.ts
"use client";

import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import { addReminderAction, removeReminderAction, toggleReminderAction, updateReminderAction } from "../actions";
import { announceAlertsChanged } from "../lib/alerts";
import type { ReminderInput } from "../lib/validate";
import type { ActionResult, Reminder } from "../types";

/**
 * The saved reminder list. Each change is sent as one operation on one reminder, so the server
 * applies it to the stored list and keeps other tabs' changes.
 */
export function useReminderStore(initial: Reminder[]) {
  const [reminders, setReminders] = useState<Reminder[]>(initial);
  const latest = useRef<Reminder[]>(initial);

  /** Shows the change at once, then takes the server's list. Puts the old list back if the server refused. */
  const persist = useCallback((optimistic: Reminder[], send: () => Promise<ActionResult<Reminder[]>>) => {
    const previous = latest.current;
    latest.current = optimistic;
    setReminders(optimistic);
    const undo = (message: string) => {
      if (latest.current === optimistic) {
        latest.current = previous;
        setReminders(previous);
      }
      toast.error(message);
    };
    send()
      .then((result) => {
        if (!result.ok) {
          undo(result.error);
          return;
        }
        latest.current = result.data;
        setReminders(result.data);
        announceAlertsChanged();
      })
      .catch(() => undo("Could not save reminders. Check your connection and try again."));
  }, []);

  const toggleReminder = useCallback(
    (id: string) => {
      persist(
        latest.current.map((item) => (item.id === id ? { ...item, enabled: !item.enabled } : item)),
        () => toggleReminderAction(id),
      );
    },
    [persist],
  );

  const removeReminder = useCallback(
    (id: string) => {
      persist(
        latest.current.filter((item) => item.id !== id),
        () => removeReminderAction(id),
      );
    },
    [persist],
  );

  /** Changes one reminder. Its id and creation day stay, so the schedule does not shift. */
  const updateReminder = useCallback(
    (id: string, changes: Partial<Omit<Reminder, "id" | "createdAt">>) => {
      persist(
        latest.current.map((item) => (item.id === id ? { ...item, ...changes } : item)),
        () => updateReminderAction(id, changes),
      );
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
