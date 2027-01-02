// src/features/tools/daily-schedule/hooks/useHabitStore.ts
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { saveHabitDataAction } from "../actions";
import { MAX_HABITS, NAME_MAX, normalizeHabitData, removeHabit, setAmount, toggleCompletion } from "../lib/habits";
import { newId } from "../lib/ids";
import { SECTION_NAME_MAX } from "../lib/sections";
import type { Habit, HabitData } from "../types";

/** Fields the user chooses when creating or editing a habit. */
export type HabitInput = Omit<Habit, "id" | "createdAt" | "archivedAt">;

/**
 * Habits, ticks, and logged amounts. The page keeps the whole document in state and saves it to
 * the server after every change (the same whole-document model as before).
 */
export function useHabitStore(initial: HabitData) {
  const [data, setData] = useState<HabitData>(initial);
  const latest = useRef<HabitData>(initial);

  const [saveError, setSaveError] = useState<string | null>(null);
  // Saves in flight, and a short "Saved" confirmation after the last one succeeds.
  const [pending, setPending] = useState(0);
  const [saved, setSaved] = useState(false);
  const savedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(savedTimer.current), []);

  // A full page load during a save would drop it, so ask first while one is in flight.
  const saving = pending > 0;
  useEffect(() => {
    if (!saving) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [saving]);

  const commit = useCallback((next: HabitData) => {
    const clean = normalizeHabitData(next);
    latest.current = clean;
    setData(clean);
    setPending((count) => count + 1);
    saveHabitDataAction(clean)
      .then((result) => {
        setPending((count) => count - 1);
        setSaveError(result.ok ? null : result.error);
        if (!result.ok) return;
        setSaved(true);
        clearTimeout(savedTimer.current);
        savedTimer.current = setTimeout(() => setSaved(false), 2000);
      })
      .catch(() => {
        setPending((count) => count - 1);
        setSaveError("Could not save your schedule. Check your connection.");
      });
  }, []);

  const addHabit = useCallback(
    (input: HabitInput) => {
      const current = latest.current;
      if (current.habits.length >= MAX_HABITS) return;
      const habit: Habit = {
        ...input,
        name: input.name.trim().slice(0, NAME_MAX),
        id: newId(),
        createdAt: new Date().toISOString(),
        archivedAt: null,
      };
      commit({ ...current, habits: [...current.habits, habit] });
    },
    [commit],
  );

  const updateHabit = useCallback(
    (habitId: string, input: HabitInput) => {
      const current = latest.current;
      commit({
        ...current,
        habits: current.habits.map((habit) =>
          habit.id === habitId ? { ...habit, ...input, name: input.name.trim().slice(0, NAME_MAX) } : habit,
        ),
      });
    },
    [commit],
  );

  const setArchived = useCallback(
    (habitId: string, archived: boolean) => {
      const current = latest.current;
      commit({
        ...current,
        habits: current.habits.map((habit) =>
          habit.id === habitId ? { ...habit, archivedAt: archived ? new Date().toISOString() : null } : habit,
        ),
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

  const logAmount = useCallback(
    (habitId: string, day: string, value: number) => {
      const current = latest.current;
      commit({ ...current, amounts: setAmount(current.amounts, day, habitId, value) });
    },
    [commit],
  );

  const removeOne = useCallback(
    (habitId: string) => {
      commit(removeHabit(latest.current, habitId));
    },
    [commit],
  );

  /** Adds a section at the end of the list. Callers check the name is new and the limit is not reached. */
  const addSection = useCallback(
    (name: string) => {
      const current = latest.current;
      commit({ ...current, sections: [...current.sections, { id: newId(), name: name.trim().slice(0, SECTION_NAME_MAX) }] });
    },
    [commit],
  );

  /** Removes a section. Its tasks move to Anytime; nothing else is lost. */
  const removeSection = useCallback(
    (sectionId: string) => {
      const current = latest.current;
      commit({
        ...current,
        sections: current.sections.filter((section) => section.id !== sectionId),
        habits: current.habits.map((habit) => (habit.sectionId === sectionId ? { ...habit, sectionId: null } : habit)),
      });
    },
    [commit],
  );

  return {
    habits: data.habits,
    completions: data.completions,
    amounts: data.amounts,
    sections: data.sections,
    data,
    saveError,
    saving,
    saved,
    retrySave: () => commit(latest.current),
    addHabit,
    updateHabit,
    setArchived,
    toggleDay,
    logAmount,
    removeOne,
    addSection,
    removeSection,
  };
}

export type HabitStore = ReturnType<typeof useHabitStore>;
