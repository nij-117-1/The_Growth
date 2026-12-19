# Async code and error handling

## Error classes
```ts
// src/lib/errors.ts
export class AppError extends Error {
  constructor(
    message: string,
    readonly code: string,
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = new.target.name;
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string, id: string, options?: { cause?: unknown }) {
    super(`${resource} ${id} not found`, "not_found", options);
  }
}

export class ValidationError extends AppError {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, "validation_failed", options);
  }
}
```
- Always preserve the original error as `cause` when wrapping: `throw new AppError("could not load order", "load_failed", { cause: err })`.
- Map domain errors to HTTP status codes in one place at the edge, not inside services.
- Never throw strings or plain objects.

## Narrowing `catch`
`catch (e)` gives `unknown`.
```ts
try {
  await run();
} catch (e) {
  if (e instanceof NotFoundError) return null;
  throw e; // not ours, do not swallow it
}
```
Catch only what you can handle. Rethrow the rest. If you log and rethrow, log once, at the boundary, to avoid duplicate noise.

## Result type for expected failures
Use it where failure is a normal outcome (parsing, lookups, validation), and exceptions for the truly exceptional.
```ts
export type Result<T, E = Error> = { ok: true; value: T } | { ok: false; error: E };

export const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });
export const err = <E>(error: E): Result<never, E> => ({ ok: false, error });

function parsePort(input: string): Result<number, string> {
  const n = Number(input);
  return Number.isInteger(n) && n > 0 && n < 65536 ? ok(n) : err(`invalid port: ${input}`);
}

const r = parsePort(raw);
if (!r.ok) { /* r.error is string */ } else { /* r.value is number */ }
```
Pick one approach per module and stay consistent. Do not mix throwing and `Result` for the same kind of failure.

## Async rules
1. Every promise is awaited, returned, or explicitly handled. Turn on `@typescript-eslint/no-floating-promises`.
2. Independent work runs in parallel:
   ```ts
   const [user, orders] = await Promise.all([getUser(id), getOrders(id)]);
   ```
   Use `Promise.allSettled` when one failure must not cancel the rest.
3. Do not pass an `async` callback to `forEach`. Use `for...of` for sequential work or `Promise.all(items.map(...))` for parallel.
4. Limit concurrency for large batches. A simple chunked loop, or a library such as `p-limit`, avoids opening thousands of connections.
5. Do not `await` in a loop when the iterations are independent.

## Timeouts and cancellation
Every network or database call that can hang needs a timeout.
```ts
async function fetchJson(url: string, ms = 5000): Promise<unknown> {
  const res = await fetch(url, { signal: AbortSignal.timeout(ms) });
  if (!res.ok) throw new AppError(`upstream ${res.status}`, "upstream_error");
  return res.json();
}
```
- Accept an optional `signal?: AbortSignal` in functions that do long work and pass it down.
- `AbortSignal.any([a, b])` combines a caller's signal with a timeout, where the runtime supports it.

## Retries
- Retry only idempotent operations, and only on transient errors (network failures, 429, 503).
- Use exponential backoff with jitter and a maximum attempt count.
- Never retry validation errors or 4xx responses other than 429.

## Process-level handlers
Register `unhandledRejection` and `uncaughtException` handlers that log and exit. Do not try to continue; the process state is unknown. A supervisor (Kubernetes, systemd, a process manager) restarts it. See `node-service-structure.md` for the shutdown sequence.

## Pitfalls
- `return somePromise` inside `try` without `await`: the `catch` will not see its rejection. Use `return await` inside `try` blocks.
- `.catch(() => {})` as a way to silence errors.
- A promise created but never awaited inside a request handler, so the error surfaces after the response is sent.
- Error messages that include secrets, tokens, or full request bodies.
- Race conditions from shared module-level state across concurrent requests.
