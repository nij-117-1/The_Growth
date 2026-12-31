/**
 * Per-user coach data: the concepts the person saved and their progress. Server-only. The username
 * must come from validateIdentity(). Stored concepts are checked again when read, so a damaged or
 * hand-edited file cannot put an unchecked rule into a question.
 */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { checkConcept, StoredConceptSchema, type Concept } from "./concept";
import { normalizeProgress, type CoachProgress } from "./progress";

const NAMESPACE = "gym.coach";
export const MAX_SAVED_CONCEPTS = 30;

export interface CoachData {
  concepts: Concept[];
  progress: CoachProgress;
}

interface Stored {
  concepts?: unknown;
  progress?: unknown;
}

/** Keeps only saved concepts that pass the same checks as a new one. */
function usableConcepts(value: unknown): Concept[] {
  if (!Array.isArray(value)) return [];
  const out: Concept[] = [];
  for (const item of value) {
    const parsed = StoredConceptSchema.safeParse(item);
    if (!parsed.success || checkConcept(parsed.data)) continue;
    out.push(parsed.data);
    if (out.length >= MAX_SAVED_CONCEPTS) break;
  }
  return out;
}

export function toCoachData(stored: Stored | null | undefined): CoachData {
  return { concepts: usableConcepts(stored?.concepts), progress: normalizeProgress(stored?.progress) };
}

export async function readCoach(username: string): Promise<CoachData> {
  return toCoachData(await readUserData<Stored>(username, NAMESPACE, {}));
}

/** Read, change and write under the file lock. The updater gets the cleaned data. */
export async function updateCoach(username: string, change: (data: CoachData) => CoachData): Promise<CoachData> {
  const next = await updateUserData<Stored>(username, NAMESPACE, {}, (stored) => {
    const result = change(toCoachData(stored));
    return { concepts: result.concepts, progress: result.progress };
  });
  return toCoachData(next);
}
