"use client";

import { useState, useTransition } from "react";
import type { ActionResult } from "@/features/path/types";

/** Runs a server action, keeping what was typed and showing a plain message on failure. */
export function useSave() {
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  function run<T>(action: () => Promise<ActionResult<T>>, done?: (data: T) => void) {
    setError("");
    startTransition(async () => {
      const result = await action().catch(() => null);
      if (result?.ok) done?.(result.data);
      else setError(result?.error ?? "Could not reach the server. Nothing was changed. Try again.");
    });
  }
  return { error, pending, run };
}
