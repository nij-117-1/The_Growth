// src/features/tools/habit-tracker/hooks/useHabitStore.ts
"use client";

import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import { saveHabitDataAction } from "../actions";
import { MAX_HABITS, NAME_MAX, removeHabit, toggleCompletion } from "../lib/habits";
import { newId } from "../lib/ids";
import type { HabitData } from "../types";

/**
 * Habits and daily ticks. The page keeps the full document in state and saves it to the
 * server after every change, the same whole-document model the RN app used.
 */
export function useHabitStore(initial: HabitData) {
  const [data, setData] = useState<HabitData>(initial);
  const latest = useRef<HabitData>(initial);

  const commit = useCallback((next: HabitData) => {
    latest.current = next;
    setData(next);
    saveHabitDataAction(next)
      .then((result) => {
        if (!result.ok) toast.error(result.error);
      })
      .catch(() => toast.error("Could not save habits. Check your connection and try again."));
  }, []);

  const addHabit = useCallback(
    (name: string) => {
      const current = latest.current;
      if (current.habits.length >= MAX_HABITS) return;
      commit({
        ...current,
        habits: [
          ...current.habits,
          { id: newId(), name: name.trim().slice(0, NAME_MAX), createdAt: new Date().toISOString() },
        ],
      });
    },
    [commit],
  );

  const toggleDay = useCallback(
    (habitId: string, day: string) => {
      const current = latest.current;
      commit({ ...current, completions: toggleCompletion(current.completions, day, habitId) });
    },
    [commit],
  );

  const removeOne = useCallback(
    (habitId: string) => {
      commit(removeHabit(latest.current, habitId));
    },
    [commit],
  );

  return { habits: data.habits, completions: data.completions, addHabit, toggleDay, removeOne };
}

export type HabitStore = ReturnType<typeof useHabitStore>;
