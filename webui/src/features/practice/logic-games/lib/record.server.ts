/**
 * Writes a finished Logic Games round to the activity log, once. Server only.
 * The day and the time come from the server clock; the caller never sends XP or log entries.
 */
import "server-only";
import { readActivity, recordActivity } from "@/features/activity-log/lib/store";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { roundEntry, roundXpBeforeCap, type LogicRoundFacts } from "./record";

export interface RecordedRound {
  /** False when this round was already written (for example, a finished round opened again). */
  recorded: boolean;
  /** The XP the round earns before the daily cap. Zero when it was not written now. */
  xp: number;
}

export async function recordLogicRound(
  username: string,
  facts: Omit<LogicRoundFacts, "day" | "at">,
  now: Date = new Date(),
): Promise<RecordedRound> {
  const entry = roundEntry({ ...facts, day: dateKey(now), at: now.toISOString() });
  // The first result of a round stands: a round already in the log is not written again.
  const log = await readActivity(username);
  if (log.some((item) => item.key === entry.key)) return { recorded: false, xp: 0 };
  const saved = await recordActivity(username, [entry]);
  return { recorded: saved, xp: saved ? roundXpBeforeCap(entry) : 0 };
}
