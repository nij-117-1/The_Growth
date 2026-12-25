/** Server Actions for Focus Session. The owner comes from validateIdentity(). */
"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { removeActivity } from "@/features/activity-log/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { logPractice } from "../practice/lib/store";
import { recordSession } from "../progress/lib/store";
import { TASK_MAX, WENT } from "./lib/focus";
import { updateFocus } from "./lib/store";

const PATH = "/gym/think/focus-session";
const schema = z.object({
  id: z.string().regex(/^[a-z0-9-]{8,64}$/),
  task: z.string().trim().min(1).max(TASK_MAX),
  minutes: z.number().int().min(1).max(45),
  distractions: z.number().int().min(0).max(999),
  went: z.enum(WENT),
});

export async function saveFocusAction(input: z.input<typeof schema>): Promise<{ ok: boolean }> {
  try {
    const { username } = await validateIdentity();
    const session = schema.parse(input);
    let added = false;
    await updateFocus(username, (list) => {
      if (list.some((item) => item.id === session.id)) return list;
      added = true;
      return [{ ...session, at: new Date().toISOString() }, ...list];
    });
    if (added) {
      await logPractice(username, { kind: "think", activity: "focus-session", correct: 0, total: 0, ms: null }).catch(() => {});
      await recordSession(username, {
        key: `gym:focus:${session.id}`,
        result: { area: "focus", activity: "Focus sessions", correct: session.minutes, total: session.distractions },
        log: { area: "mind", label: "Focus session", proof: "session", minutes: session.minutes },
      });
    }
    revalidatePath(PATH);
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function deleteFocusAction(id: string): Promise<{ ok: boolean }> {
  try {
    const { username } = await validateIdentity();
    const target = z.string().max(64).parse(id);
    await updateFocus(username, (list) => list.filter((item) => item.id !== target));
    await removeActivity(username, [`gym:focus:${target}`]);
    revalidatePath(PATH);
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
