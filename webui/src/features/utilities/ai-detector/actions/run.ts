/**
 * Shared error handling for the two AI Detector actions. Errors come back as
 * values because production builds hide messages thrown from server actions.
 */
import "server-only";

import { unstable_rethrow } from "next/navigation";
import type { ActionResult } from "../types";
import { withTimeout } from "../lib/with-timeout";

/** Longest wait for one model check. Past this, the page shows the error and keeps the text. */
const ACTION_LIMIT_MS = 90_000;

export async function asActionResult<T>(
  failureMessage: string,
  run: () => Promise<ActionResult<T>>,
): Promise<ActionResult<T>> {
  try {
    return await withTimeout(run(), ACTION_LIMIT_MS, (): ActionResult<T> => {
      console.error("AI detector action timed out:", failureMessage);
      return { ok: false, error: failureMessage };
    });
  } catch (error) {
    unstable_rethrow(error); // let auth redirects through
    console.error(failureMessage, error);
    return { ok: false, error: failureMessage };
  }
}
