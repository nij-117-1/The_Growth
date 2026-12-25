/** Saves one studio drill result. The owner comes from validateIdentity(). No sound or picture is sent. */
"use server";

import { z } from "zod";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { logPractice } from "../practice/lib/store";

const result = z.object({
  activity: z.string().regex(/^(ear|rhythm|colour|figure|record)(\.[A-Za-z0-9 ]+){0,2}$/).max(40),
  correct: z.number().int().min(0).max(1000),
  total: z.number().int().min(0).max(1000),
});

export type StudioResult = z.infer<typeof result>;

export async function logStudioAction(input: StudioResult): Promise<{ ok: boolean }> {
  try {
    const { username } = await validateIdentity();
    await logPractice(username, { kind: "studio", ...result.parse(input), ms: null });
    return { ok: true };
  } catch (error) {
    console.error("[studio] Could not save the result:", error);
    return { ok: false };
  }
}
