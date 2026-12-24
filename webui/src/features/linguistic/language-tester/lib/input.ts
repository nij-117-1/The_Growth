// src/features/linguistic/language-tester/lib/input.ts
/**
 * Input helpers for the Language Tester actions: zod validation of action input.
 * Pure functions, no network access.
 */
import type { z } from "zod";

/** Validates an action input with zod. Throws the given message when it fails. */
export function parseOrThrow<S extends z.ZodType>(schema: S, value: unknown, message: string): z.output<S> {
  const result = schema.safeParse(value);
  if (!result.success) throw new Error(message);
  return result.data as z.output<S>;
}
