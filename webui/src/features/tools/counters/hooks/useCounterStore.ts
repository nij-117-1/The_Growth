// src/features/tools/counters/hooks/useCounterStore.ts
"use client";

import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import { saveCounterDataAction } from "../actions";
import { adjustCount, MAX_ITEMS, NAME_MAX, type CounterData } from "../lib/counters";
import { newId } from "../lib/ids";
import type { Countdown, Counter, TimerState } from "../types";

/**
 * Counters, countdown presets, and running timer states. The page keeps the full document in
 * state and saves it to the server after every change.
 */
export function useCounterStore(initial: CounterData) {
  const [data, setData] = useState<CounterData>(initial);
  const latest = useRef<CounterData>(initial);

  const commit = useCallback((next: CounterData) => {
    latest.current = next;
    setData(next);
    saveCounterDataAction(next)
      .then((result) => {
        if (!result.ok) toast.error(result.error);
      })
      .catch(() => toast.error("Could not save counters. Check your connection and try again."));
  }, []);

  const addCounter = useCallback(
    (name: string, target: number) => {
      const current = latest.current;
      if (current.counters.length >= MAX_ITEMS) return;
      const counter: Counter = {
        id: newId(),
        name: name.trim().slice(0, NAME_MAX),
        target,
        count: 0,
        createdAt: new Date().toISOString(),
      };
      commit({ ...current, counters: [...current.counters, counter] });
    },
    [commit],
  );

  const changeCount = useCallback(
    (id: string, delta: number) => {
      const current = latest.current;
      commit({
        ...current,
        counters: current.counters.map((counter) =>
          counter.id === id ? { ...counter, count: adjustCount(counter.count, delta) } : counter,
        ),
      });
    },
    [commit],
  );

  const resetCount = useCallback(
    (id: string) => {
      const current = latest.current;
      commit({
        ...current,
        counters: current.counters.map((counter) => (counter.id === id ? { ...counter, count: 0 } : counter)),
      });
    },
    [commit],
  );

  const removeCounter = useCallback(
    (id: string) => {
      const current = latest.current;
      commit({ ...current, counters: current.counters.filter((counter) => counter.id !== id) });
    },
    [commit],
  );

  const addCountdown = useCallback(
    (name: string, durationSec: number) => {
      const current = latest.current;
      if (current.countdowns.length >= MAX_ITEMS) return;
      const countdown: Countdown = {
        id: newId(),
        name: name.trim().slice(0, NAME_MAX),
        durationSec,
        createdAt: new Date().toISOString(),
      };
      commit({ ...current, countdowns: [...current.countdowns, countdown] });
    },
    [commit],
  );

  const removeCountdown = useCallback(
    (id: string) => {
      const current = latest.current;
      const { [id]: _removed, ...timers } = current.timers;
      commit({ ...current, countdowns: current.countdowns.filter((countdown) => countdown.id !== id), timers });
    },
    [commit],
  );

  const setTimer = useCallback(
    (id: string, timer: TimerState) => {
      const current = latest.current;
      commit({ ...current, timers: { ...current.timers, [id]: timer } });
    },
    [commit],
  );

  return {
    counters: data.counters,
    countdowns: data.countdowns,
    timers: data.timers,
    addCounter,
    changeCount,
    resetCount,
    removeCounter,
    addCountdown,
    removeCountdown,
    setTimer,
  };
}

export type CounterStore = ReturnType<typeof useCounterStore>;
