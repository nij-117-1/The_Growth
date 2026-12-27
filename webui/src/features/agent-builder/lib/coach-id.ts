/** Each skill (master subject) can have one coach agent. Its id is built from the skill's id. Client-safe and pure. */
const COACH_PREFIX = "builtin-coach-";

export const coachId = (subjectId: string): `builtin-${string}` => `${COACH_PREFIX}${subjectId}` as `builtin-${string}`;

/** The skill a coach id belongs to, or null when the id is not a coach's. */
export const coachSubjectId = (agentId: string): string | null =>
  agentId.startsWith(COACH_PREFIX) ? agentId.slice(COACH_PREFIX.length) || null : null;

export const coachName = (skillName: string) => `${skillName} Coach`;
