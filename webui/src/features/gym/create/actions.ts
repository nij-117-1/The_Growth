/** Server Actions for Create: history of saves, and "Try it this week". The owner comes from validateIdentity(). */
"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { removeActivity } from "@/features/activity-log/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { readAttempts } from "../lib/store";
import { recordSession } from "../progress/lib/store";
import { MAX_HAPPENED, MAX_TRIES, MAX_TRY } from "./lib/tries";
import { updateTries } from "./lib/store";

const saved = z.object({
  attemptId: z.string().max(64),
  ideas: z.number().int().min(1).max(100).optional(),
  kinds: z.number().int().min(0).max(100).optional(),
});

/** After a Create save. Checks the saved work is really there before counting it. */
export async function noteCreateSaveAction(input: z.input<typeof saved>): Promise<void> {
  try {
    const { username } = await validateIdentity();
    const { attemptId, ideas, kinds } = saved.parse(input);
    const attempt = (await readAttempts(username)).find((item) => item.id === attemptId && item.app === "create");
    if (!attempt || !ideas) return;
    // Only the Idea Gym score is kept here. The save itself is already counted under gym:attempt:<id>
    // by saveAttemptAction/coachAction, so logging it again would count one save twice.
    await recordSession(username, {
      key: `gym:create:${attempt.id}`,
      result: { area: "ideas", activity: "Idea Gym", correct: ideas, total: kinds ?? 0 },
    });
  } catch (error) {
    console.error("[create] Could not note the save:", error);
  }
}

const idea = z.string().trim().min(1).max(MAX_TRY);

export async function addTryAction(text: string): Promise<{ ok: boolean }> {
  try {
    const { username } = await validateIdentity();
    const parsed = idea.parse(text);
    await updateTries(username, (list) => [{ id: randomUUID(), at: new Date().toISOString(), idea: parsed, happened: "" }, ...list].slice(0, MAX_TRIES));
    revalidatePath("/gym/create");
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function reportTryAction(id: string, happened: string): Promise<{ ok: boolean }> {
  try {
    const { username } = await validateIdentity();
    const target = z.string().max(64).parse(id);
    const text = z.string().trim().min(1).max(MAX_HAPPENED).parse(happened);
    await updateTries(username, (list) => list.map((item) => (item.id === target ? { ...item, happened: text } : item)));
    await recordSession(username, { key: `gym:try:${target}`, log: { area: "craft", label: "Tried an idea", proof: "self" } });
    revalidatePath("/gym/create");
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function deleteTryAction(id: string): Promise<{ ok: boolean }> {
  try {
    const { username } = await validateIdentity();
    const target = z.string().max(64).parse(id);
    await updateTries(username, (list) => list.filter((item) => item.id !== target));
    await removeActivity(username, [`gym:try:${target}`]);
    revalidatePath("/gym/create");
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
