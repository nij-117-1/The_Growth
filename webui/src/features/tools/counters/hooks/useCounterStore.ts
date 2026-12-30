// src/features/tools/counters/hooks/useCounterStore.ts
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { saveCounterDataAction } from "../actions";
import { announceAlertsChanged } from "@/features/tools/reminders/lib/alerts";
import { adjustCount, MAX_ITEMS, NAME_MAX, type CounterData } from "../lib/counters";
import { newId } from "../lib/ids";
import { periodKeyFor, settleCounters, type RepeatingPeriod } from "../lib/periods";
import type { Countdown, Counter, CounterPeriod, TimerState } from "../types";

/**
 * Counters, countdown presets, and running timer states. The page keeps the full document in
 * state and saves it to the server after every change. Period counters are moved into the
 * current period before each change, so a count from yesterday is never added to today.
 */
export function useCounterStore(initial: CounterData) {
  const [data, setData] = useState<CounterData>(() => settleCounters(initial, new Date()));
  const latest = useRef<CounterData>(data);
  // Saves run one after another. Each one sends the latest data when it starts, so an older
  // save can never finish last and overwrite newer changes.
  const queue = useRef<Promise<void>>(Promise.resolve());
  const alertsDirty = useRef(false);

  const persist = useCallback((alertsChanged: boolean) => {
    if (alertsChanged) alertsDirty.current = true;
    queue.current = queue.current.then(() => {
      const notify = alertsDirty.current;
      alertsDirty.current = false;
      return saveCounterDataAction(latest.current)
        .then((result) => {
          if (!result.ok) toast.error(result.error);
          else if (notify) announceAlertsChanged();
        })
        .catch(() => {
          toast.error("Could not save counters. Check your connection and try again.");
        });
    });
  }, []);

  // A period may have rolled over while the page was closed. Save the settled data once.
  useEffect(() => {
    if (latest.current !== initial) persist(false);
  }, [initial, persist]);

  const commit = useCallback(
    (next: CounterData) => {
      const previous = latest.current;
      latest.current = next;
      setData(next);
      persist(next.countdowns !== previous.countdowns || next.timers !== previous.timers);
    },
    [persist],
  );

  /** The current data, moved into the current period first. */
  const settled = () => settleCounters(latest.current, new Date());

  const addCounter = useCallback(
    (name: string, target: number, period: CounterPeriod) => {
      const current = settled();
      if (current.counters.length >= MAX_ITEMS) return;
      const now = new Date();
      const counter: Counter = {
        id: newId(),
        name: name.trim().slice(0, NAME_MAX),
        target,
        count: 0,
        createdAt: now.toISOString(),
        period,
        periodKey: period === "none" ? null : periodKeyFor(now, period as RepeatingPeriod),
        met: [],
      };
      commit({ ...current, counters: [...current.counters, counter] });
    },
    [commit],
  );

  const changeCount = useCallback(
    (id: string, delta: number) => {
      const current = settled();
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
      const current = settled();
      commit({
        ...current,
        counters: current.counters.map((counter) => (counter.id === id ? { ...counter, count: 0 } : counter)),
      });
    },
    [commit],
  );

  /** Renames a counter or changes its target. The count and streak history stay. */
  const editCounter = useCallback(
    (id: string, name: string, target: number) => {
      const current = settled();
      commit({
        ...current,
        counters: current.counters.map((counter) =>
          counter.id === id ? { ...counter, name: name.trim().slice(0, NAME_MAX), target } : counter,
        ),
      });
    },
    [commit],
  );

  const removeCounter = useCallback(
    (id: string) => {
      const current = settled();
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
      const timers = { ...current.timers };
      delete timers[id];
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
    editCounter,
    removeCounter,
    addCountdown,
    removeCountdown,
    setTimer,
  };
}

export type CounterStore = ReturnType<typeof useCounterStore>;
