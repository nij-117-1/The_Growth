// src/features/learning/explainer/hooks/useToolRequest.ts
/**
 * Generic wrapper around any Server Action that generates content.
 * Handles the pending transition (for spinners), error state, and stores the
 * latest result. Used by every Explainer tool page for consistent UX.
 */
"use client";

import { useCallback, useRef, useState, useTransition } from "react";

interface UseToolRequestOptions<TData, TResult> {
  /** Async function (usually a Server Action) that produces the result. */
  run: (data: TData) => Promise<TResult>;
  /** Called with the result and the input it was generated from, after a successful run. */
  onSuccess?: (result: TResult, input: TData) => void;
}

export interface UseToolRequestResult<TData, TResult> {
  /** Latest successful result, null before the first success. */
  data: TResult | null;
  /** True while the Server Action is in flight and not stopped. */
  isPending: boolean;
  /** Human-readable error message, null when ok. */
  error: string | null;
  /** Runs the Server Action with the given payload. */
  execute: (data: TData) => void;
  /** Clears error + data (e.g. before a new run). */
  reset: () => void;
  /**
   * Stops waiting for the runs in flight. Their results and errors are discarded on the client,
   * and onSuccess is not called. The server action itself cannot be cancelled, so it may still finish.
   */
  cancel: () => void;
}

export function useToolRequest<TData, TResult>({
  run,
  onSuccess,
}: UseToolRequestOptions<TData, TResult>): UseToolRequestResult<TData, TResult> {
  const [data, setData] = useState<TResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [stopped, setStopped] = useState(false);
  const [isRunning, startTransition] = useTransition();
  // Run ids: every execute gets the next id. cancel() abandons every run started so far.
  const lastRunId = useRef(0);
  const abandonedUpTo = useRef(0);

  const execute = useCallback(
    (input: TData) => {
      const runId = ++lastRunId.current;
      setError(null);
      setStopped(false);
      startTransition(async () => {
        try {
          const result = await run(input);
          if (runId <= abandonedUpTo.current) return;
          setData(result);
          onSuccess?.(result, input);
        } catch (err) {
          if (runId <= abandonedUpTo.current) return;
          setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
          setData(null);
        }
      });
    },
    [run, onSuccess]
  );

  const cancel = useCallback(() => {
    abandonedUpTo.current = lastRunId.current;
    setStopped(true);
  }, []);

  const reset = useCallback(() => {
    setData(null);
    setError(null);
  }, []);

  return { data, isPending: isRunning && !stopped, error, execute, reset, cancel };
}
