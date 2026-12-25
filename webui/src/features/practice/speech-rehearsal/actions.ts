"use server";

import { z } from "zod";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { logDone } from "../communication/log";

/** Logs one rehearsal. Only the random take id reaches the server, never audio or text. */
export async function recordRehearsalAction(takeId: string): Promise<void> {
  const { username } = await validateIdentity();
  const id = z.uuid().parse(takeId);
  await logDone(username, `practice:rehearsal:${id}`, { source: "practice", area: "craft", proof: "session", label: "Speech rehearsal" });
}
