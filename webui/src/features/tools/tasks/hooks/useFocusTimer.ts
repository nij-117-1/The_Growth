"use client";

/**
 * Holds the focus timer and the task it is for at page level. The Focus view unmounts when a
 * task is opened, so keeping this state in the page lets a running session carry on behind the
 * editor. The clock ticks once a second while the session runs. Rules are in lib/focus.ts.
 */
import { useEffect, useState } from "react";
import { initialFocus, tickFocus, type FocusState } from "../lib/focus";

export function useFocusTimer() {
  const [timer, setTimer] = useState<FocusState>(() => initialFocus(25));
  const [chosenId, setChosenId] = useState<string | null>(null);
  const running = timer.status === "running";

  // The clock is read inside the callback, never during render.
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setTimer((state) => tickFocus(state, Date.now())), 1000);
    return () => window.clearInterval(id);
  }, [running]);

  return { timer, setTimer, chosenId, setChosenId };
}
