// src/features/learning/subtopic-lister/lib/abort.ts
/**
 * Client-side cancel for a Server Action. The server call keeps running and its result is
 * ignored; the UI stops waiting for it as soon as the signal fires. Client-safe.
 */

export const CANCELLED = Symbol("cancelled");

export type Cancelled = typeof CANCELLED;

export function untilAborted<T>(promise: Promise<T>, signal: AbortSignal): Promise<T | Cancelled> {
  return new Promise<T | Cancelled>((resolve, reject) => {
    if (signal.aborted) {
      resolve(CANCELLED);
      return;
    }
    const onAbort = () => resolve(CANCELLED);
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
