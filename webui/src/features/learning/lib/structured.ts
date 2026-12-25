// src/features/learning/lib/structured.ts
/**
 * runStructured for learning features: adds the learner's active master subject as background.
 * Other areas use features/ai/lib/structured, which sends no subject.
 */
import "server-only";
import type { z } from "zod";
import { runStructured as runBase, type StructuredInput } from "@/features/ai/lib/structured";
import { currentMasterSubject } from "@/features/master-subject/lib/context";

export async function runStructured<S extends z.ZodType>(input: StructuredInput<S>) {
  const masterSubject = input.masterSubject !== undefined ? input.masterSubject : await currentMasterSubject();
  return runBase<S>({ ...input, masterSubject });
}
