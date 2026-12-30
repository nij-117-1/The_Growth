/** Server Actions for Memory Gym. The owner comes from validateIdentity(). */
"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { logPractice } from "@/features/gym/practice/lib/store";
import { recordSession } from "../progress/lib/store";
import { ACTIVITIES, EXERCISES } from "./lib/exercises";
import { MAX_PALACES, MAX_PLACES, MAX_TEXT, palaceProblem, sameRoute, type Palace } from "./lib/palace";
import { updatePalaces } from "./lib/store";

const round = z
  .object({
    activity: z.enum(ACTIVITIES),
    correct: z.number().int().min(0).max(100),
    total: z.number().int().min(1).max(100),
    ms: z.number().min(0).max(3_600_000),
  })
  .refine((r) => r.correct <= r.total);

export async function recordRoundAction(input: z.input<typeof round>): Promise<{ ok: boolean }> {
  try {
    const { username } = await validateIdentity();
    const done = round.parse(input);
    await logPractice(username, { kind: "memory", ...done });
    const { correct, total } = done;
    const title = EXERCISES[done.activity].title;
    await recordSession(username, {
      key: `gym:memory:${randomUUID()}`,
      result: { area: "memory", activity: title, correct, total },
      log: { area: "mind", label: `Memory: ${title}`, proof: "measured", correct, total },
    });
    revalidatePath("/remember/memory");
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

const palaceInput = z.object({
  id: z.string().max(64).nullable(),
  name: z.string().trim().max(MAX_TEXT),
  places: z.array(z.string().trim().min(1).max(MAX_TEXT)).max(MAX_PLACES),
});

export type PalaceResult = { ok: true; palaces: Palace[] } | { ok: false; error: string };

export async function savePalaceAction(input: z.input<typeof palaceInput>): Promise<PalaceResult> {
  try {
    const { username } = await validateIdentity();
    const parsed = palaceInput.safeParse(input);
    if (!parsed.success) return { ok: false, error: "Check the name and places, then try again." };
    const { id, name, places } = parsed.data;
    const problem = palaceProblem(name, places);
    if (problem) return { ok: false, error: problem };
    let refused = "";
    const palaces = await updatePalaces(username, (list) => {
      if (id) {
        if (!list.some((p) => p.id === id)) refused = "That palace no longer exists. Reload the page.";
        // A rename or a changed stop keeps the last walk only when the route is the same.
        return list.map((p) => {
          if (p.id !== id) return p;
          const keep = p.last && sameRoute(p.places, places) ? { last: p.last } : {};
          return { id, name, places, ...keep };
        });
      }
      if (list.length >= MAX_PALACES) {
        refused = `You can keep up to ${MAX_PALACES} palaces. Delete one first.`;
        return list;
      }
      return [...list, { id: randomUUID(), name, places }];
    });
    if (refused) return { ok: false, error: refused };
    revalidatePath("/remember/memory/palace");
    return { ok: true, palaces };
  } catch {
    return { ok: false, error: "Your palace could not be saved. Your text is still here, so try again." };
  }
}

const resultInput = z
  .object({
    id: z.string().max(64),
    correct: z.number().int().min(0).max(MAX_PLACES),
    total: z.number().int().min(1).max(MAX_PLACES),
  })
  .refine((r) => r.correct <= r.total);

/** Keeps the last walk on a palace, so the list can show it. The round itself is logged by recordRoundAction. */
export async function recordPalaceResultAction(input: z.input<typeof resultInput>): Promise<PalaceResult> {
  try {
    const { username } = await validateIdentity();
    const parsed = resultInput.safeParse(input);
    if (!parsed.success) return { ok: false, error: "That result could not be saved." };
    const { id, correct, total } = parsed.data;
    const palaces = await updatePalaces(username, (list) =>
      list.map((p) => (p.id === id ? { ...p, last: { correct, total } } : p)),
    );
    return { ok: true, palaces };
  } catch {
    return { ok: false, error: "That result could not be saved." };
  }
}

export async function deletePalaceAction(id: string): Promise<PalaceResult> {
  try {
    const { username } = await validateIdentity();
    const target = z.string().max(64).parse(id);
    const palaces = await updatePalaces(username, (list) => list.filter((p) => p.id !== target));
    revalidatePath("/remember/memory/palace");
    return { ok: true, palaces };
  } catch {
    return { ok: false, error: "The palace could not be deleted. Try again." };
  }
}
