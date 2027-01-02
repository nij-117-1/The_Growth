import { Metadata } from "next";
import { redirect } from "next/navigation";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { checkPlace } from "@/features/sessions/lib/place-check";
import { createSession } from "@/features/sessions/lib/session-repo";
import type { PlaceOption, SessionPlace } from "@/features/sessions/lib/session-place";
import { TheoreticalForm } from "@/features/practice/testing-portal/components/forms/TheoreticalForm";
import { listSkills } from "@/features/user-data/lib/skill-store";

export const metadata: Metadata = {
  title: "Theoretical Questions | Test yourself",
  description: "Generate theoretical and open-ended questions on any topic.",
};

const TOOL_ID = "practice.testing-portal.theoretical";

/**
 * ?skill=<id>&sub=<subskillId>&new=1 (from a skill page) opens a new session for that place, then
 * opens it. ?session=<id> opens a session. Each session knows its skill and subskill.
 */
export default async function TheoreticalRoutePage({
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
    if (sessionId) redirect(`/test-yourself/theoretical?session=${sessionId}`);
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

  return (
    <>
      <SetPageTitle title="Theoretical Questions" />
      <ToolSessions toolId={TOOL_ID} label="question set" places={places} initialSessionId={session}>
        <TheoreticalForm places={places} />
      </ToolSessions>
    </>
  );
}
