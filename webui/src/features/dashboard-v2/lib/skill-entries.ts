/** One skill's activity entries, with the subskill filled in where an older log lacks it. Server only. */
import "server-only";
import type { ActivityEntry } from "@/features/activity-log/types";
import { readAppInSkill } from "@/features/user-data/lib/skill-store";

/** Logs from before entries carried a subskill: MCQ results are matched to it by the set they came from. */
export async function withSubskills(username: string, skillId: string, entries: ActivityEntry[]): Promise<ActivityEntry[]> {
  const files = await readAppInSkill<{ id: string }[]>(username, skillId, "mcq-sets").catch(() => []);
  const bySet = new Map<string, string>(
    files.flatMap(({ subskillId, data }) => (subskillId ? data.map((set) => [`mcq:${set.id}`, subskillId] as const) : [])),
  );
  return entries.map((entry) => (entry.subskillId || !bySet.has(entry.key) ? entry : { ...entry, subskillId: bySet.get(entry.key) }));
}
