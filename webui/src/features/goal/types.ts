// src/features/goal/types.ts
import type { PackId } from "@/features/path/types";

/**
 * The one goal a person states once. It is not stored on its own: it is read from, and written to,
 * My Path, the master subject and the Mind Gym profile, so those keep working as before.
 * Client-safe.
 */
export interface SharedGoal {
  goal: string;
  /** The kind of field of the active path. Null when there is no active path. */
  pack: PackId | null;
  /** Null when the person has not said how much time they have. */
  minutesPerDay: number | null;
  /** The active master subject, when there is one. */
  subjectName: string | null;
  /** True when My Path holds an active path for this person. */
  hasPath: boolean;
}
