/** Server Actions for the bias record. The owner comes from the session, never from the client. */
"use server";

import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { safeAction, UserFacingError, type ActionResult } from "@/lib/action-result";
import { BiasRoundSchema, type BiasRound } from "../lib/record";
import { putRound, removeRound } from "../lib/store";

async function who() {
  const { username } = await validateIdentity();
  return { username, scope: await getMasterSubjectScope(username) };
}

export async function saveBiasRoundAction(input: BiasRound): Promise<ActionResult<BiasRound[]>> {
  return safeAction(async () => {
    const round = BiasRoundSchema.safeParse(input);
    if (!round.success) throw new UserFacingError("This round could not be saved.");
    const { username, scope } = await who();
    return putRound(username, scope, round.data);
  }, "Your round was not saved. Try again.");
}

export async function deleteBiasRoundAction(id: string): Promise<ActionResult<BiasRound[]>> {
  return safeAction(async () => {
    const { username, scope } = await who();
    return removeRound(username, scope, String(id));
  }, "The round was not deleted. Try again.");
}
