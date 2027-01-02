/**
 * Server side of the Logic Games place: loads the person's skills for the place picker, and turns a
 * place sent from the browser into the topic the model may see. Server only.
 */
import "server-only";
import { UserFacingError } from "@/lib/action-result";
import { checkPlace } from "@/features/sessions/lib/place-check";
import { placeSubskillName, type PlaceOption } from "@/features/sessions/lib/session-place";
import { listSkills } from "@/features/user-data/lib/skill-store";
import { namesASkill, SKILL_AS_TOPIC_MESSAGE, type LogicWhere } from "./place";

/** The person's active skills and their active subskills, for the session place picker. */
export async function loadLogicPlaces(username: string): Promise<PlaceOption[]> {
  return listSkills(username)
    .then((skills) =>
      skills
        .filter((item) => !item.archived)
        .map((item) => ({
          skillId: item.id,
          name: item.name,
          subskills: item.subskills.map(({ id, name, archived, stage }) => ({ id, name, archived, level: stage })),
        })),
    )
    .catch(() => []);
}

/** The place as the server has checked it: the person's own, not archived. Null for General. */
export async function checkLogicWhere(username: string, where: LogicWhere | null): Promise<LogicWhere | null> {
  if (!where) return null;
  const place = await checkPlace(username, where).catch((error: unknown) => {
    throw new UserFacingError(error instanceof Error ? error.message : "That place is not available.");
  });
  return place ? { skillId: place.skillId, subskillId: place.subskillId } : null;
}

/** What the model is told about the place: the topic, and the skill and subskill names (null when not set). */
export interface LogicContext {
  topic: string;
  skill: string | null;
  subskill: string | null;
}

/**
 * The place the model is given. In a subskill session the topic is that subskill's name, whatever the browser
 * sent, and the skill and subskill names are both passed. In a skill-only session the typed topic is kept and
 * the skill name is passed. A typed topic that is only the name of one of the person's skills is refused.
 * A place that is not the person's own (or is archived) is refused before anything reaches the model.
 */
export async function resolveLogicContext(username: string, where: LogicWhere | null, typed: string): Promise<LogicContext> {
  const options = await loadLogicPlaces(username);
  let skill: string | null = null;
  if (where) {
    const place = await checkPlace(username, where).catch((error: unknown) => {
      throw new UserFacingError(error instanceof Error ? error.message : "That place is not available.");
    });
    if (place) {
      skill = options.find((item) => item.skillId === place.skillId)?.name ?? null;
      if (place.subskillId) {
        const subskill = placeSubskillName(place, options) || null;
        return { topic: subskill ?? "", skill, subskill };
      }
    }
  }
  if (namesASkill(typed, options)) throw new UserFacingError(SKILL_AS_TOPIC_MESSAGE);
  return { topic: typed, skill, subskill: null };
}

/** The topic the model is given (see resolveLogicContext). */
export async function resolveLogicTopic(username: string, where: LogicWhere | null, typed: string): Promise<string> {
  return (await resolveLogicContext(username, where, typed)).topic;
}
