"use client";
// src/features/learning/topic-of-the-day/hooks/useCancellableAction.ts
/**
 * Runs a long server call that the learner can stop. Cancel stops the wait on the client only;
 * the server call may still finish, and its result is then discarded by the caller.
 */
import { useCallback, useRef, useState } from "react";
import { ABORTED, raceAbort } from "../lib/abort";

export type CancellableOutcome<T> = { status: "done"; value: T } | { status: "cancelled" };

export function useCancellableAction() {
  const [running, setRunning] = useState(false);
  const controllerRef = useRef<AbortController | null>(null);

  const run = useCallback(async <T,>(call: () => Promise<T>): Promise<CancellableOutcome<T>> => {
    const controller = new AbortController();
    controllerRef.current = controller;
    setRunning(true);
    try {
      const result = await raceAbort(call(), controller.signal);
      if (result === ABORTED) return { status: "cancelled" };
      return { status: "done", value: result };
    } finally {
      if (controllerRef.current === controller) controllerRef.current = null;
      setRunning(false);
    }
  }, []);

  const cancel = useCallback(() => {
    controllerRef.current?.abort();
  }, []);

  return { running, run, cancel };
}
