/**
 * Which skill an id belongs to for this user. Pure, so it can be tested without the server.
 * A skill id that is not in this user's own list is "not found", so nothing leaks about other people.
 */
export interface OwnedSkillCandidate {
  id: string;
  name: string;
  profile: { level?: string };
}

export function findOwnedSkill<T extends OwnedSkillCandidate>(subjects: readonly T[], skillId: string): T | null {
  if (!skillId || skillId.length > 100) return null;
  return subjects.find((s) => s.id === skillId) ?? null;
}

/** A beginner starts on Easy. Everyone else starts on Normal. */
export const isBeginner = (skill: OwnedSkillCandidate): boolean => skill.profile.level === "beginner";
