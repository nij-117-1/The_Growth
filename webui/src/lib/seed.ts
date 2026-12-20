// src/lib/seed.ts
/**
 * Fresh per-request seed for LLM prompts. A UUID makes every run unique, so two quick clicks
 * (or two users) never share a seed the way a millisecond timestamp can. Safe on the server and
 * in the browser (falls back when crypto.randomUUID is missing, e.g. non-secure contexts).
 */
export function newSeed(prefix: string): string {
  const id =
    typeof globalThis.crypto?.randomUUID === "function"
      ? globalThis.crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
  return `${prefix}_${id}`;
}
