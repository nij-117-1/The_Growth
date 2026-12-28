/** One row per skill for the Overview: its status, level and goal. Pure and client-safe. */
import { score } from "../../activity-log/lib/xp";
import type { ActivityEntry } from "../../activity-log/types";
import { skillEntries } from "./progress";
import { skillStatus, type SkillStatus } from "./skill-status";

export interface SubjectLike {
  id: string;
  name: string;
  kind: string;
  profile: { goal?: string | null };
}

export interface SkillRow {
  id: string;
  name: string;
  kind: string;
  goal: string;
  /** Null when the activity log could not be read, so the status is unknown rather than "new". */
  status: SkillStatus | null;
  level: number;
  xp: number;
}

export function skillRows(subjects: readonly SubjectLike[], log: readonly ActivityEntry[] | null, legacyId: string | null, today: string): SkillRow[] {
  return subjects.map((subject) => {
    const mine = log ? skillEntries(log, subject.id, legacyId) : null;
    const points = mine ? score(mine) : null;
    return {
      id: subject.id,
      name: subject.name,
      kind: subject.kind,
      goal: subject.profile.goal?.trim() ?? "",
      status: mine ? skillStatus(mine, today) : null,
      level: points?.level ?? 1,
      xp: points?.total ?? 0,
    };
  });
}
