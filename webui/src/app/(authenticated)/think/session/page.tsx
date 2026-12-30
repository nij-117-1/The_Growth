import type { Metadata } from "next";
import { DailySession } from "@/features/gym/daily-session/components/DailySession";
import { buildSession, type DueCounts } from "@/features/gym/daily-session/lib/view";
import { readPracticeLog } from "@/features/gym/practice/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { listQuestions } from "@/features/learning/memory-questions/lib/db";
import { isDue } from "@/features/learning/memory-questions/lib/review";
import { getMemorySummary } from "@/features/learning/memory-revision/lib/summary";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Daily brain session | Mind Gym" };

async function dueReviews(username: string, now: Date): Promise<DueCounts | null> {
  try {
    const scope = await getMasterSubjectScope(username);
    const [sets, questions] = await Promise.all([getMemorySummary(username, scope, now), listQuestions(username, scope)]);
    return { sets: sets.dueNow, questions: questions.filter((question) => isDue(question, now)).length };
  } catch (error) {
    console.error("[gym] Could not read due reviews:", error);
    return null;
  }
}

export default async function SessionPage() {
  const { username } = await validateIdentity();
  const now = new Date();
  const [log, due] = await Promise.all([
    readPracticeLog(username).catch((error) => {
      console.error("[gym] Could not read the practice log:", error);
      return null;
    }),
    dueReviews(username, now),
  ]);

  return (
    <>
      <SetPageTitle title="" />
      <DailySession view={buildSession(log ?? [], due, now)} logFailed={log === null} />
    </>
  );
}
