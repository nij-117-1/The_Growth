/** Saves one studio drill result. The owner comes from validateIdentity(). No sound or picture is sent. */
"use server";

import { randomUUID } from "node:crypto";
import { z } from "zod";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { logPractice } from "../practice/lib/store";
import { recordSession } from "../progress/lib/store";

const result = z.object({
  activity: z.string().regex(/^(ear|rhythm|colour|figure|record)(\.[A-Za-z0-9 ]+){0,2}$/).max(40),
  correct: z.number().int().min(0).max(1000),
  total: z.number().int().min(0).max(1000),
}).refine((done) => done.correct <= done.total, { message: "correct cannot be more than total" });

export type StudioResult = z.infer<typeof result>;

export async function logStudioAction(input: StudioResult): Promise<{ ok: boolean }> {
  try {
    const { username } = await validateIdentity();
    const done = result.parse(input);
    await logPractice(username, { kind: "studio", ...done, ms: null });
    // One key per finished drill, so each drill counts once in the activity log.
    await recordSession(username, {
      key: `gym:studio:${randomUUID()}`,
      log: { area: "craft", label: "Studio drill", proof: "measured", correct: done.correct, total: done.total },
    });
    return { ok: true };
  } catch (error) {
    console.error("[studio] Could not save the result:", error);
    return { ok: false };
  }
}
