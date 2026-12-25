/** Server Actions for the decision journal. The owner comes from validateIdentity(). Text stays on the server; no AI. */
"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { removeActivity } from "@/features/activity-log/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { isDateKey } from "@/features/tools/tasks/lib/dates";
import { recordSession } from "../progress/lib/store";
import { DECISION_LIMIT, OUTCOMES, TEXT_MAX } from "./lib/decisions";
import { updateDecisions } from "./lib/store";

const PATH = "/gym/think/decisions";
const text = z.string().trim().max(TEXT_MAX);
const entry = z.object({
  id: z.string().regex(/^[a-z0-9-]{8,64}$/),
  choice: text.min(1),
  options: text,
  expect: text.min(1),
  risk: text,
  sure: z.number().int().min(50).max(99),
  followUp: z.string().refine(isDateKey),
});
const review = z.object({ id: z.string().max(64), what: text, outcome: z.enum(OUTCOMES) });

type Result = { ok: true } | { ok: false; error: string };
const failed: Result = { ok: false, error: "Could not save. Your text is still here, so try again." };

export async function addDecisionAction(input: z.input<typeof entry>): Promise<Result> {
  try {
    const { username } = await validateIdentity();
    const parsed = entry.safeParse(input);
    if (!parsed.success) return { ok: false, error: "Write the choice, what you expect and a date to check." };
    let full = false;
    await updateDecisions(username, (list) => {
      if (list.some((d) => d.id === parsed.data.id)) return list;
      if (list.length >= DECISION_LIMIT) {
        full = true;
        return list;
      }
      return [{ ...parsed.data, createdAt: new Date().toISOString(), result: null }, ...list];
    });
    if (full) return { ok: false, error: `You can keep ${DECISION_LIMIT} decisions. Delete one first.` };
    await recordSession(username, { key: `gym:decision:${parsed.data.id}`, log: { area: "mind", label: "Decision written down", proof: "self" } });
    revalidatePath(PATH);
    return { ok: true };
  } catch {
    return failed;
  }
}

export async function reviewDecisionAction(input: z.input<typeof review>): Promise<Result> {
  try {
    const { username } = await validateIdentity();
    const { id, what, outcome } = review.parse(input);
    await updateDecisions(username, (list) => list.map((d) => (d.id === id ? { ...d, result: { at: new Date().toISOString(), what, outcome } } : d)));
    await recordSession(username, { key: `gym:decision-check:${id}`, log: { area: "mind", label: "Decision checked", proof: "self" } });
    revalidatePath(PATH);
    return { ok: true };
  } catch {
    return failed;
  }
}

export async function deleteDecisionAction(id: string): Promise<{ ok: boolean }> {
  try {
    const { username } = await validateIdentity();
    const target = z.string().max(64).parse(id);
    await updateDecisions(username, (list) => list.filter((d) => d.id !== target));
    await removeActivity(username, [`gym:decision:${target}`, `gym:decision-check:${target}`]);
    revalidatePath(PATH);
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
