/** The system text for a conversation's skill and subskill. Server only. */
import "server-only";
import { readSkill } from "@/features/user-data/lib/skill-store";
import { placeInstructions, readPlace } from "./chat-place";

export async function placeSystem(username: string, metadata: Record<string, unknown> | null | undefined): Promise<string | undefined> {
  const place = readPlace(metadata);
  if (!place) return undefined;
  const skill = await readSkill(username, place.skillId).catch(() => null);
  if (!skill) return undefined;
  const subskill = skill.subskills.find((item) => item.id === place.subskillId);
  return placeInstructions(skill.name, subskill && { name: subskill.name, level: subskill.stage });
}
