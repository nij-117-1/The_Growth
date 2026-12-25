/** Writes finished communication practice to the activity log. The username must come from the server. */
import "server-only";
import { createHash } from "node:crypto";
import { recordActivity } from "@/features/activity-log/lib/store";
import type { Area, Proof, SourceId } from "@/features/activity-log/types";
import { dateKey } from "@/features/tools/tasks/lib/dates";

/** A short stable id, so the same work counts once and no user text ends up in the key. */
export const shortHash = (text: string) => createHash("sha256").update(text).digest("hex").slice(0, 16);

export async function logDone(username: string, key: string, entry: { source: SourceId; area: Area; proof: Proof; label: string }) {
  await recordActivity(username, [{ key, day: dateKey(new Date()), at: new Date().toISOString(), ...entry }]);
}
