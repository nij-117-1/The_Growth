"use server";

import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { recordDaily } from "../shared/log";

/** A round was finished. Nothing about the answers is stored. */
export async function finishScamRoundAction(): Promise<void> {
  const { username } = await validateIdentity();
  await recordDaily(username, "spot-scam", "Scam spotting practice");
}
