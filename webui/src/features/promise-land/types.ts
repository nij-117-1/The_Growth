// src/features/promise-land/types.ts

/** A goal is something you aim for. A promise is something you have committed to. */
export type PromiseKind = "goal" | "promise";

export interface PromiseItem {
  id: string;
  text: string;
  kind: PromiseKind;
  /** Local calendar day as YYYY-MM-DD, or null when no date is set. */
  dueDate: string | null;
  completed: boolean;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Everything Promise Land stores for one user. Saved server-side as one document. */
export interface PromiseDocument {
  items: PromiseItem[];
}
