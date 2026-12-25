/** One activity-log line for the practical life tools. Server-only. */
import "server-only";
import { recordActivity } from "@/features/activity-log/lib/store";
import type { Area } from "@/features/activity-log/types";
import { dateKey } from "@/features/tools/tasks/lib/dates";

/** Counts once a day per key prefix. `label` must be a fixed neutral name. */
export async function recordDaily(username: string, prefix: string, label: string, area: Area = "life"): Promise<void> {
  const now = new Date();
  const day = dateKey(now);
  await recordActivity(username, [{ key: `tools:${prefix}:${day}`, day, at: now.toISOString(), source: "tools", area, proof: "session", label }]);
}
