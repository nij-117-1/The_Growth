// src/features/learning/conceptual-bridge/lib/parse.ts
/**
 * Local zod parse helper for the Conceptual Bridge server action. Throws a
 * readable error when a payload does not match its schema.
 */
import type { z } from "zod";

export function parseOrThrow<T>(schema: z.ZodType<T>, value: unknown, label: string): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    throw new Error(`${label}: ${parsed.error.issues.map((issue) => issue.message).join(", ")}`);
  }
  return parsed.data;
}
