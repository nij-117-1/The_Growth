/**
 * Resolves with the work's result, or with `onTimeout()` if the work has not settled within `ms`.
 * The work itself is not cancelled. Used so a model call that never answers cannot leave the page
 * spinning for minutes: the person gets the plain error and keeps their text.
 */
export async function withTimeout<T>(work: Promise<T>, ms: number, onTimeout: () => T): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<T>((resolve) => {
    timer = setTimeout(() => resolve(onTimeout()), ms);
  });
  try {
    return await Promise.race([work, limit]);
  } finally {
    clearTimeout(timer);
  }
}
