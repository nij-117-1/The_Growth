"use client";

import { useState, useTransition } from "react";
import type { ActionResult } from "../../types";

/** Runs a Server Action and keeps one error and one success message for it. */
export function useAction() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function run(action: () => Promise<ActionResult<null>>, success = "", done?: () => void) {
    setError("");
    setNotice("");
    startTransition(async () => {
      try {
        const result = await action();
        if (!result.ok) return setError(result.error);
        setNotice(success);
        done?.();
      } catch {
        setError("Could not reach the server. Try again.");
      }
    });
  }

  return { pending, error, notice, run };
}
