import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { AnswerForm } from "@/features/practice/testing-portal/components/forms/AnswerForm";

export const metadata: Metadata = {
  title: "Expert Answer | Test yourself",
  description: "Ask a high-level question and get a comprehensive subject-matter-expert answer.",
};

export default function ExpertAnswerRoutePage() {
  return (
    <>
      <SetPageTitle title="Expert Answer" />
      <ToolSessions toolId="practice.testing-portal.answer" label="answer" picker description={metadata.description}>
        <AnswerForm />
      </ToolSessions>
    </>
  );
}
