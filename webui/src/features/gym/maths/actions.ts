/** Server Action for the Maths track. The owner comes from validateIdentity(). */
"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { logPractice } from "../practice/lib/store";
import { recordSession } from "../progress/lib/store";
import type { MathsProgress } from "./lib/progress";
import { saveMaths } from "./lib/store";
import { TOPIC_INFO, TOPICS } from "./lib/topics";

const schema = z.object({
  id: z.string().regex(/^[a-z0-9-]{8,64}$/),
  mode: z.enum(["placement", "review", ...TOPICS]),
  answers: z.array(z.object({ topic: z.enum(TOPICS), level: z.number().int().min(1).max(3), correct: z.boolean() })).min(1).max(30),
});

export async function saveMathsRoundAction(input: z.input<typeof schema>): Promise<{ ok: true; progress: MathsProgress } | { ok: false }> {
  try {
    const { username } = await validateIdentity();
    const { id, mode, answers } = schema.parse(input);
    const progress = await saveMaths(username, answers, mode === "placement");
    const correct = answers.filter((a) => a.correct).length;
    const title = mode === "placement" ? "Starting check" : mode === "review" ? "Missed ones again" : TOPIC_INFO[mode].title;
    await logPractice(username, { kind: "think", activity: `maths:${mode}`, correct, total: answers.length, ms: null }).catch((error) =>
      console.error("[maths] could not write the practice log", error),
    );
    await recordSession(username, {
      key: `gym:maths:${id}`,
      result: { area: "maths", activity: title, correct, total: answers.length },
      log: { area: "mind", label: `Maths: ${title}`, proof: "measured", correct, total: answers.length },
    });
    revalidatePath("/gym/think/maths");
    return { ok: true, progress };
  } catch {
    return { ok: false };
  }
}
