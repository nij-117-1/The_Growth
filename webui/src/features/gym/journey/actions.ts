// src/features/gym/journey/actions.ts
/** Server Actions for My Journey. The owner always comes from validateIdentity(). */
"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { removeActivity } from "@/features/activity-log/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { normalizeInner } from "../feel/lib/calm";
import { updateInner } from "../feel/lib/inner-store";
import { updateCheckIns } from "../feel/lib/store";
import { updateAttempts } from "../lib/store";
import { clearProgress } from "../think/lib/store";
import { LIMITS, type ActionResult } from "../types";
import { GOALS } from "./lib/profile";
import { saveProfile } from "./lib/store";

const profileSchema = z.object({
  goals: z.array(z.enum(GOALS)).max(GOALS.length),
  field: z.string().trim().max(LIMITS.field),
  minutes: z.union([z.literal(5), z.literal(10), z.literal(20)]).nullable(),
});

export async function saveGymProfileAction(input: z.input<typeof profileSchema>): Promise<ActionResult<null>> {
  const identity = await validateIdentity();
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: `Keep your field under ${LIMITS.field} characters.` };
  try {
    await saveProfile(identity.username, parsed.data);
  } catch (error) {
    console.error("[gym] Could not save the goals:", error);
    return { ok: false, error: "Could not save. Your choices are still here, so try again." };
  }
  revalidatePath("/gym");
  return { ok: true, data: null };
}

export async function deleteAllAttemptsAction(confirmation: string): Promise<ActionResult<null>> {
  const identity = await validateIdentity();
  if (confirmation !== "DELETE") return { ok: false, error: "Type DELETE to confirm." };
  try {
    const logged: string[] = [];
    await updateAttempts(identity.username, (list) => {
      logged.push(...list.flatMap(({ id }) => [`gym:attempt:${id}`, `gym:create:${id}`]));
      return [];
    });
    await updateCheckIns(identity.username, (list) => {
      logged.push(...list.map(({ id }) => `checkin:${id}`));
      return [];
    });
    await updateInner(identity.username, (data) => {
      logged.push(
        ...data.moments.map(({ id }) => `moments:${id}`),
        ...data.notes.map(({ id }) => `notes:${id}`),
        ...data.bounces.map(({ id }) => `bounces:${id}`),
      );
      return normalizeInner({});
    });
    await clearProgress(identity.username);
    await removeActivity(identity.username, logged);
  } catch (error) {
    console.error("[gym] Could not delete all attempts:", error);
    return { ok: false, error: "Could not delete. Try again." };
  }
  revalidatePath("/gym");
  return { ok: true, data: null };
}
