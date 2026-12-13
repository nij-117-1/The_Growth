// src/lib/validate.ts
import type { z } from "zod";

/** Parses a value with a zod schema. Throws "label: message" on failure. Used by server actions. */
export function safeParse<T>(schema: z.ZodType<T>, value: unknown, label: string): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    throw new Error(`${label}: ${parsed.error.issues.map((i) => i.message).join(", ")}`);
  }
  return parsed.data;
}
