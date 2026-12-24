import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { InterviewPage } from "@/features/practice/interview/components/pages/InterviewPage";

export const metadata: Metadata = {
  title: "Interview Simulator | Practice",
  description:
    "Practise for a real job interview: one question at a time, a score with a stronger answer, and a report of what to work on.",
};

export default function InterviewRoutePage() {
  return (
    <>
      <SetPageTitle title="Interview Simulator" />
      <ToolSessions toolId="practice.interview" label="interview" picker description={metadata.description}>
        <InterviewPage />
      </ToolSessions>
    </>
  );
}
