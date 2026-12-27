import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SolverForm } from "@/features/practice/testing-portal/components/forms/SolverForm";

export const metadata: Metadata = {
  title: "Solve an MCQ | Test yourself",
  description: "Paste an existing multiple-choice question and get the correct option with the reasoning.",
};

export default function SolveMcqRoutePage() {
  return (
    <>
      <SetPageTitle title="Solve an MCQ" />
      <ToolSessions toolId="practice.testing-portal.solver" label="MCQ solve" picker description={metadata.description}>
        <SolverForm />
      </ToolSessions>
    </>
  );
}
