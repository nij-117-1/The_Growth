/** Learning completions in the activity log. The username must come from the signed-in session. Never throws. */
import "server-only";
import { recordActivity, removeActivity } from "@/features/activity-log/lib/store";
import type { Proof } from "@/features/activity-log/types";
import { dateKey } from "@/features/tools/tasks/lib/dates";

export async function recordLearning(username: string, key: string, label: string, done = true, proof: Proof = "self"): Promise<void> {
  const full = `learning:${key}`;
  if (!done) return void (await removeActivity(username, [full]));
  const now = new Date();
  await recordActivity(username, [{ key: full, day: dateKey(now), at: now.toISOString(), source: "learning", area: "knowledge", proof, label }]);
}
