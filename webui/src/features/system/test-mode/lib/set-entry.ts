/**
 * The activity-log entry for one finished MCQ set. Pure. One entry per set, keyed by the set id, so
 * it is counted once. A late test has no entry and gets no XP.
 */
import type { ActivityEntry, Difficulty } from "../../../activity-log/types";

export function setActivityEntry(input: {
  setId: string;
  day: string;
  at: string;
  difficulty: Difficulty;
  count: number;
  percent: number;
  late: boolean;
}): ActivityEntry | null {
  if (input.late) return null;
  return {
    key: `mcq-set:${input.setId}`,
    day: input.day,
    at: input.at,
    source: "practice",
    area: "knowledge",
    proof: "measured",
    // A neutral label: never the topic the person typed.
    label: `MCQ set, ${input.count} question${input.count === 1 ? "" : "s"}`,
    difficulty: input.difficulty,
    result: input.percent,
    total: input.count,
  };
}
