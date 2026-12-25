/** Server Action for the Think trainers. The owner comes from validateIdentity(). */
"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { logPractice } from "@/features/gym/practice/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { addResult } from "./lib/store";
import { isTimedKind, MAX_ANSWER_MS, QUESTION_KINDS, SKILLS } from "./lib/types";

const schema = z.object({
  skill: z.enum(SKILLS),
  kind: z.enum(QUESTION_KINDS),
  correct: z.boolean(),
  ms: z.number().int().positive().transform((ms) => Math.min(ms, MAX_ANSWER_MS)),
  /** Timed mode was on. */
  timed: z.boolean(),
});

export async function recordResultAction(input: z.input<typeof schema>): Promise<{ ok: boolean }> {
  try {
    const identity = await validateIdentity();
    const { skill, kind, correct, ms, timed } = schema.parse(input);
    await addResult(identity.username, skill, correct, timed && isTimedKind(kind) ? { kind, ms } : undefined);
    // The practice log is secondary: if it fails, the saved progress still counts.
    try {
      await logPractice(identity.username, { kind: "think", activity: kind, correct: correct ? 1 : 0, total: 1, ms });
    } catch (error) {
      console.error("think: could not write the practice log", error);
    }
    revalidatePath("/gym/think");
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
