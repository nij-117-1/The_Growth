// src/lib/validate.ts
import type { z } from "zod";
import { UserFacingError } from "@/lib/action-result";

/**
 * Parses a value with a zod schema. Throws a UserFacingError "label: message" on failure, so
 * safeAction can show it. Used by server actions.
 */
export function safeParse<T>(schema: z.ZodType<T>, value: unknown, label: string): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    throw new UserFacingError(`${label}: ${parsed.error.issues.map((i) => i.message).join(", ")}`);
  }
  return parsed.data;
}
