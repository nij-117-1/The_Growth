/** Loads, writes and edits a map's tutor guide. It is saved apart from the map, so it never conflicts. */
"use client";

import { useCallback, useState } from "react";
import { mapGuideAction, saveMapGuideAction } from "../actions/assist";
import type { GuideState } from "../components/MapGuide";
import type { ActionResult } from "../types";

export function useMapGuide(mapId: string, initial: string): GuideState {
  const [text, setText] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async (task: () => Promise<ActionResult<string>>) => {
    setBusy(true);
    setError(null);
    try {
      const result = await task();
      if (result.ok) setText(result.data);
      else setError(result.error);
    } catch {
      setError("Could not reach the server.");
    } finally {
      setBusy(false);
    }
  }, []);

  return {
    text,
    busy,
    error,
    // The guide is written after a map is created, so fetch it when the learner first looks.
    load: () => {
      if (!text && !busy) void run(() => mapGuideAction(mapId));
    },
    rewrite: () => void run(() => mapGuideAction(mapId, true)),
    save: (next) => void run(() => saveMapGuideAction(mapId, next)),
  };
}
