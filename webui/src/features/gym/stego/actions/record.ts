/** Server Action for the Find record. The owner comes from the session, never from the client. */
"use server";

import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { safeAction, UserFacingError, type ActionResult } from "@/lib/action-result";
import { StegoSetSchema, type StegoSet } from "../lib/record";
import { putSet } from "../lib/store";

export async function saveStegoSetAction(input: StegoSet): Promise<ActionResult<StegoSet[]>> {
  return safeAction(async () => {
    const set = StegoSetSchema.safeParse(input);
    if (!set.success) throw new UserFacingError("This set could not be saved.");
    const { username } = await validateIdentity();
    const scope = await getMasterSubjectScope(username);
    return putSet(username, scope, { ...set.data, at: new Date().toISOString() });
  }, "Your score was not saved. Try again.");
}
