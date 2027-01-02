/**
 * Checks that a session's skill and subskill are the person's own and not archived. Server only.
 * Everything that saves a place goes through here, so a session can never point at someone else's skill.
 */
import "server-only";
import { finalSubskillId } from "@/features/user-data/lib/skill-index";
import { readSkill } from "@/features/user-data/lib/skill-store";
import { SessionError } from "./session-repo";
import type { SessionPlace } from "./session-place";

export async function checkPlace(username: string, place: SessionPlace | null): Promise<SessionPlace | null> {
  if (!place) return null;
  const skill = await readSkill(username, place.skillId).catch(() => null);
  if (!skill || skill.archived) throw new SessionError("That skill no longer exists.");
  if (!place.subskillId) return { skillId: skill.id, subskillId: null };
  const current = finalSubskillId(skill, place.subskillId);
  const item = skill.subskills.find((candidate) => candidate.id === current);
  if (!current || !item || item.archived) throw new SessionError("That subskill no longer exists.");
  return { skillId: skill.id, subskillId: current };
}
