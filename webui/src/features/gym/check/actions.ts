/** Server Actions for the Brain check-in. The owner comes from validateIdentity(). */
"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { logPractice } from "@/features/gym/practice/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { recordSession } from "../progress/lib/store";
import { REASONING_ITEMS, SPAN_MAX, SPEED_MAX, WORD_COUNT, type CheckResult } from "./lib/check";
import { addCheck, clearChecks } from "./lib/store";

const tally = (max: number) =>
  z
    .object({ correct: z.number().int().min(0), total: z.number().int().min(0).max(max) })
    .refine((t) => t.correct <= t.total)
    .nullable();

const schema = z
  .object({
    id: z.string().regex(/^[a-z0-9-]{8,64}$/),
    words: tally(WORD_COUNT),
    span: z.number().int().min(0).max(SPAN_MAX).nullable(),
    speed: tally(SPEED_MAX),
    reasoning: tally(REASONING_ITEMS),
  })
  .refine((s) => s.words !== null || s.span !== null || s.speed !== null || s.reasoning !== null);

export async function saveCheckAction(
  input: z.input<typeof schema>,
): Promise<{ ok: true; history: CheckResult[] } | { ok: false }> {
  try {
    const { username } = await validateIdentity();
    const { id, ...scores } = schema.parse(input);
    const { added, history } = await addCheck(username, id, scores);
    if (added) {
      // The result is already saved; a failed practice log must not report it as lost.
      await logPractice(username, { kind: "check", activity: "check", correct: 0, total: 0, ms: null }).catch(() => {});
      await recordSession(username, { key: `gym:check:${id}`, log: { area: "mind", label: "Brain check-in", proof: "measured" } });
    }
    revalidatePath("/test-yourself/brain-check-in");
    return { ok: true, history };
  } catch {
    return { ok: false };
  }
}

export async function deleteCheckHistoryAction(): Promise<{ ok: boolean }> {
  try {
    const { username } = await validateIdentity();
    await clearChecks(username);
    revalidatePath("/test-yourself/brain-check-in");
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
