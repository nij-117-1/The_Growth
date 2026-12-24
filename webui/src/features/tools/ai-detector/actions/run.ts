/**
 * Shared error handling for the two AI Detector actions. Errors come back as
 * values because production builds hide messages thrown from server actions.
 */
import "server-only";

import { unstable_rethrow } from "next/navigation";
import type { ActionResult } from "../types";

export async function asActionResult<T>(
  failureMessage: string,
  run: () => Promise<ActionResult<T>>,
): Promise<ActionResult<T>> {
  try {
    return await run();
  } catch (error) {
    unstable_rethrow(error); // let auth redirects through
    console.error(failureMessage, error);
    return { ok: false, error: failureMessage };
  }
}
