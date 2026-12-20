// src/features/learning/topic-of-the-day/lib/abort.ts
/**
 * Lets the browser stop waiting for a server action. A server action cannot be aborted, so the
 * server call may still finish (and save its result). This helper only stops the wait: once the
 * signal aborts, the caller gets ABORTED and the late result is ignored.
 * Safe for client and server code (no imports).
 */

export const ABORTED = Symbol("aborted");

export function raceAbort<T>(promise: Promise<T>, signal: AbortSignal): Promise<T | typeof ABORTED> {
  if (signal.aborted) {
    // The call has already started; swallow its eventual error so it is not reported as unhandled.
    promise.catch(() => undefined);
    return Promise.resolve(ABORTED);
  }
  return new Promise((resolve, reject) => {
    const onAbort = () => resolve(ABORTED);
    signal.addEventListener("abort", onAbort, { once: true });
    promise.then(
      (value) => {
        signal.removeEventListener("abort", onAbort);
        resolve(value);
      },
      (error: unknown) => {
        signal.removeEventListener("abort", onAbort);
        reject(error);
      },
    );
  });
}
