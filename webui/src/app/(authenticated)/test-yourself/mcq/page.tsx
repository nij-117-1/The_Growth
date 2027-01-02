import { Metadata } from "next";
import { redirect } from "next/navigation";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { checkPlace } from "@/features/sessions/lib/place-check";
import { createSession } from "@/features/sessions/lib/session-repo";
import { placeKey, type PlaceOption, type SessionPlace } from "@/features/sessions/lib/session-place";
import { McqForm } from "@/features/practice/testing-portal/components/forms/McqForm";
import { placeFor, readSettings, type McqSettings, type Where } from "@/features/practice/testing-portal/lib/mcq-store";
import { listSkills } from "@/features/user-data/lib/skill-store";

export const metadata: Metadata = {
  title: "MCQ Generator | Test yourself",
  description: "Generate multiple-choice questions on any topic with answers and explanations.",
};

const TOOL_ID = "practice.testing-portal.mcq";

/**
 * ?skill=<id>&sub=<subskillId>&new=1 (from a skill page) opens a new session for that place, then
 * opens it. ?session=<id> opens a session. Each session knows its skill and subskill.
 */
export default async function McqRoutePage({
  searchParams,
}: {
  searchParams: Promise<{ session?: string; skill?: string; sub?: string; new?: string }>;
}) {
  const { username } = await validateIdentity();
  const { session, skill, sub, new: fresh } = await searchParams;

  if (fresh === "1" && skill) {
    const sessionId = await checkPlace(username, { skillId: skill, subskillId: sub || null })
      .then((place: SessionPlace | null) => createSession(username, TOOL_ID, "", place))
      .then((meta) => meta.id)
      .catch(() => null);
    // Redirecting removes ?new=1, so a reload does not make another session.
    if (sessionId) redirect(`/test-yourself/mcq?session=${sessionId}`);
  }

  const places: PlaceOption[] = await listSkills(username)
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

  // Each place keeps its own last settings, so the form starts with the choices made there.
  const wheres: { key: string; where: Where }[] = [{ key: placeKey(null), where: { skillId: null, subskillId: null } }];
  for (const item of places) {
    wheres.push({ key: placeKey({ skillId: item.skillId, subskillId: null }), where: { skillId: item.skillId, subskillId: null } });
    for (const subskill of item.subskills.filter((candidate) => !candidate.archived)) {
      wheres.push({
        key: placeKey({ skillId: item.skillId, subskillId: subskill.id }),
        where: { skillId: item.skillId, subskillId: subskill.id },
      });
    }
  }
  const settingsByPlace: Record<string, McqSettings | null> = {};
  await Promise.all(
    wheres.map(async ({ key, where }) => {
      settingsByPlace[key] = await placeFor(username, where)
        .then((place) => readSettings(username, place))
        .catch(() => null);
    }),
  );

  return (
    <>
      <SetPageTitle title="MCQ Generator" />
      <ToolSessions toolId={TOOL_ID} label="MCQ session" places={places} initialSessionId={session}>
        <McqForm places={places} settingsByPlace={settingsByPlace} />
      </ToolSessions>
    </>
  );
}
