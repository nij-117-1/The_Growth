/** Server Actions return errors as data: Next.js hides thrown messages in production. */
export type EngineResult<T> = { ok: true; data: T } | { ok: false; error: string };
