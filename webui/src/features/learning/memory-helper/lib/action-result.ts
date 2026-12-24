/**
 * Errors as values for the memory Server Actions. Production builds hide the message of an
 * error thrown by a Server Action, so the action returns it and the client throws it again.
 */
import { unstable_rethrow } from "next/navigation";

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

const GENERIC = "Something went wrong. Please try again.";

/** Server side: runs the action body and turns a thrown error into a value. */
export async function asResult<T>(task: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await task() };
  } catch (err) {
    // redirect() and friends must reach Next.js.
    unstable_rethrow(err);
    console.error(err);
    // System and file errors can carry server paths, so their text is not sent to the browser.
    const internal = !(err instanceof Error) || "code" in err || err.name === "JsonFileCorruptError";
    return { ok: false, error: internal ? GENERIC : err.message };
  }
}

/** Client side: returns the data, or throws the action's message for the caller's catch. */
export function unwrap<T>(result: ActionResult<T>): T {
  if (!result.ok) throw new Error(result.error);
  return result.data;
}
