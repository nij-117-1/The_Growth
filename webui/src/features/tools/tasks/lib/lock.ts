// src/features/tools/tasks/lib/lock.ts
/**
 * Runs async jobs one at a time per key, so two read-modify-write cycles on the
 * same user's tasks file never interleave. In-process only: it protects one
 * server instance, not several.
 */
const chains = new Map<string, Promise<unknown>>();

export function withLock<T>(key: string, job: () => Promise<T>): Promise<T> {
  const previous = chains.get(key) ?? Promise.resolve();
  const run = previous.then(job, job);
  const tail = run.then(
    () => undefined,
    () => undefined,
  );
  chains.set(key, tail);
  void tail.then(() => {
    if (chains.get(key) === tail) chains.delete(key);
  });
  return run;
}
