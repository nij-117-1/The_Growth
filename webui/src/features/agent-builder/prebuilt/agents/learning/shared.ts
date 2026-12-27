/** Helpers shared by the Learning agents' tools. */
import { getMasterSubjectScope, getMasterSubjectsForUser } from "@/features/master-subject/lib/context";

export const NO_SUBJECT = "Choose a master subject first from the Learning page.";

/**
 * The same master subject scope the app pages use. Without an active subject, lists are empty.
 * A skill coach passes `subjectId` to stay on its own skill whichever one is active.
 */
export async function readScope(username: string, subjectId?: string) {
  const scope = await getMasterSubjectScope(username);
  if (!subjectId) return scope;
  const subject = (await getMasterSubjectsForUser(username)).subjects.find((item) => item.id === subjectId) ?? null;
  return { ...scope, activeId: subject?.id ?? null, subject };
}

/** Scope for a change: refuses when no subject is active, so nothing is saved without a tag. */
export async function writeScope(username: string, subjectId?: string) {
  const scope = await readScope(username, subjectId);
  if (!scope.activeId) throw new Error(NO_SUBJECT);
  return { ...scope, activeId: scope.activeId };
}

/** Added to read results so the model can explain an empty list. */
export function subjectInfo(scope: Awaited<ReturnType<typeof readScope>>) {
  return scope.subject ? { masterSubject: scope.subject.name } : { masterSubject: null, note: NO_SUBJECT };
}

export function short(value: string, max = 200): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

/** Trimmed, non-blank text list with bounded items. */
export function lines(values: string[] | undefined, max = 300, count = 20): string[] {
  return (values ?? []).map((v) => v.trim().slice(0, max)).filter(Boolean).slice(0, count);
}

export const keyOf = (value: string) => value.trim().toLowerCase();

export const now = () => new Date().toISOString();
