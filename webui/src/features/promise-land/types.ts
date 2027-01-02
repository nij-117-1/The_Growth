// src/features/promise-land/types.ts

/** A goal is something you aim for. A promise is something you have committed to. */
export type PromiseKind = "goal" | "promise";

export interface PromiseItem {
  id: string;
  text: string;
  /** Optional longer note. Empty string when none. */
  description: string;
  kind: PromiseKind;
  /** Local calendar day as YYYY-MM-DD, or null when no date is set. */
  dueDate: string | null;
  completed: boolean;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  /** Set on the goal made from a skill's goal: the skill's id. Missing or null on other items. */
  skillId?: string | null;
  /** Label shown on a skill's goal, such as "Skill: Guitar". Missing or null on other items. */
  tag?: string | null;
}

/** Everything Promise Land stores for one user. Saved server-side as one document. */
export interface PromiseDocument {
  items: PromiseItem[];
}
