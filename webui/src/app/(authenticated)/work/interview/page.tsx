import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { InterviewPage, type InterviewSeed } from "@/features/practice/interview/components/pages/InterviewPage";
import { interviewFocus } from "@/features/career/lib/board";
import { readCareer } from "@/features/career/lib/store";
import { cvPrefill } from "@/features/practice/interview/lib/cv-prefill";
import { validateIdentity } from "@/features/identity/lib/auth-guard";

export const metadata: Metadata = {
  title: "Interview Simulator | Practice",
  description:
    "Practise for a real job interview: one question at a time, a score with a stronger answer, and a report of what to work on.",
};

export default async function InterviewRoutePage({ searchParams }: { searchParams: Promise<{ application?: string }> }) {
  const { application } = await searchParams;
  let seed: InterviewSeed | null = null;
  const { username } = await validateIdentity();
  const doc = await readCareer(username).catch(() => null);
  if (application) {
    const found = doc?.applications.find((item) => item.id === application);
    if (found) seed = { role: found.role, company: found.company, focus: interviewFocus(found) };
  }
  const cv = cvPrefill(doc?.cv ?? null);
  return (
    <>
      <SetPageTitle title="Interview Simulator" />
      <ToolSessions toolId="practice.interview" label="interview" picker title="Interview Simulator" description={metadata.description}>
        <InterviewPage seed={seed} cv={cv} />
      </ToolSessions>
    </>
  );
}
