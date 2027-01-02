import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { AnswerForm } from "@/features/practice/testing-portal/components/forms/AnswerForm";
import { AnswersFrame } from "@/features/test-yourself/answers/components/AnswersFrame";
import { ANSWERS_ABOUT } from "@/features/test-yourself/answers/lib/about";

export const metadata: Metadata = {
  title: "Expert Answer | Answers",
  description: "Ask a high-level question and get a comprehensive subject-matter-expert answer.",
};

export default function ExpertAnswerRoutePage() {
  return (
    <>
      <SetPageTitle title="Answers" />
      <AnswersFrame mode="expert" description={ANSWERS_ABOUT}>
        <ToolSessions toolId="practice.testing-portal.answer" label="answer" picker description={metadata.description}>
          <AnswerForm />
        </ToolSessions>
      </AnswersFrame>
    </>
  );
}
