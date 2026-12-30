// src/features/skills-page/lib/skill-list.ts
/**
 * Pure rules for the /skills page: which skill is in use, which ones are listed, and the wording
 * of the count and the limit notice. No server or React imports, so tests run in plain Node.
 */
import { MAX_MASTER_SUBJECTS, type MasterSubjectsState, type MasterSubjectView } from "../../master-subject/types";

export interface SkillListView {
  /** The skill in use, or null when none is chosen. */
  inUse: MasterSubjectView | null;
  /** Every other skill, in saved order. */
  others: MasterSubjectView[];
  total: number;
  /** Some skills exist but none is in use (for example after the one in use was deleted). */
  needsChoice: boolean;
  atLimit: boolean;
}

export function buildSkillList(state: MasterSubjectsState): SkillListView {
  const inUse = state.activeId ? (state.subjects.find((s) => s.id === state.activeId) ?? null) : null;
  const others = state.subjects.filter((s) => s.id !== inUse?.id);
  const total = state.subjects.length;
  return {
    inUse,
    others,
    total,
    needsChoice: total > 0 && inUse === null,
    atLimit: total >= MAX_MASTER_SUBJECTS,
  };
}

/** "1 skill", "2 skills", "0 skills". */
export function skillCountLabel(total: number): string {
  return `${total} ${total === 1 ? "skill" : "skills"}`;
}

/** Shown when the learner has reached the limit, so the disabled add button has a reason. */
export function limitNotice(total: number): string | null {
  if (total < MAX_MASTER_SUBJECTS) return null;
  return `You have ${MAX_MASTER_SUBJECTS} skills, the most allowed. Delete one to add another.`;
}
