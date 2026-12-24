import type { ActionResult } from "../types";

/** Turns a caught error into a value, so its message survives a production build. */
export function failure(error: unknown, fallback: string): ActionResult<never> {
  return { ok: false, error: error instanceof Error && error.message ? error.message : fallback };
}
