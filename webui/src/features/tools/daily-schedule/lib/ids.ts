// src/features/tools/daily-schedule/lib/ids.ts

/** Client-side id for a new habit. Works on plain http, where crypto.randomUUID is unavailable. */
export function newId(now: number = Date.now()): string {
  return `${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
