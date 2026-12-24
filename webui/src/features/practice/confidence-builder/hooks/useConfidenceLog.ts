"use client";
// The practice log: finished tasks and the round in progress. Every change is saved on the server at once,
// and the returned log replaces the one on screen. Nothing changes until the saved log has loaded.
// Ported from the RN useConfidenceLog hook (expo-router focus reload replaced by a load on mount).

import { useCallback, useEffect, useState } from "react";
import {
  deleteConfidenceEntryAction,
  dropConfidenceRoundAction,
  loadConfidenceLogAction,
  markConfidenceRoundDoneAction,
  planConfidenceRoundAction,
  rateConfidenceRoundAction,
  saveConfidenceRoundAction,
  startConfidenceRoundAction,
  updateConfidenceEntryAction,
} from "../actions";
import { EMPTY_LOG, summarise } from "../lib/log";
import type { ActionResult, ConfidenceFocus, ConfidenceLog, ConfidenceTask, Rating } from "../types";

export function useConfidenceLog() {
  const [log, setLog] = useState<ConfidenceLog>(EMPTY_LOG);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    loadConfidenceLogAction()
      .catch(() => ({ ok: false as const, error: "Your progress could not be loaded. Reload the page." }))
      .then((result) => {
      if (!active) return;
      if (result.ok) setLog(result.data);
      else setError(result.error);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const apply = useCallback(async (request: Promise<ActionResult<ConfidenceLog>>): Promise<boolean> => {
    const result = await request.catch(() => ({ ok: false as const, error: "Could not reach the server. Try again." }));
    if (result.ok) {
      setLog(result.data);
      setError(null);
      return true;
    }
    setError(result.error);
    return false;
  }, []);

  return {
    loaded,
    log,
    active: log.active,
    entries: log.entries,
    summary: summarise(log.entries),
    error,
    startTask: (task: ConfidenceTask, focus: ConfidenceFocus) => apply(startConfidenceRoundAction(task, focus)),
    rate: (rating: Rating) => apply(rateConfidenceRoundAction(rating)),
    markTaskDone: () => apply(markConfidenceRoundDoneAction()),
    saveRound: (reflection: string) => apply(saveConfidenceRoundAction(reflection)),
    dropTask: () => apply(dropConfidenceRoundAction()),
    plan: (day: string | null) => apply(planConfidenceRoundAction(day)),
    editEntry: (id: string, reflection: string) => apply(updateConfidenceEntryAction(id, reflection)),
    deleteEntry: (id: string) => apply(deleteConfidenceEntryAction(id)),
  };
}

export type ConfidenceLogState = ReturnType<typeof useConfidenceLog>;
