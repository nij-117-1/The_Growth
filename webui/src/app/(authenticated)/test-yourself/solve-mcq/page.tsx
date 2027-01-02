import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SolverForm } from "@/features/practice/testing-portal/components/forms/SolverForm";
import { AnswersFrame } from "@/features/test-yourself/answers/components/AnswersFrame";
import { ANSWERS_ABOUT } from "@/features/test-yourself/answers/lib/about";

export const metadata: Metadata = {
  title: "Solve an MCQ | Answers",
  description: "Paste an existing multiple-choice question and get the correct option with the reasoning.",
};

export default function SolveMcqRoutePage() {
  return (
    <>
      <SetPageTitle title="Answers" />
      <AnswersFrame mode="solve" description={ANSWERS_ABOUT}>
        <ToolSessions toolId="practice.testing-portal.solver" label="MCQ solve" picker description={metadata.description}>
          <SolverForm />
        </ToolSessions>
      </AnswersFrame>
    </>
  );
}
