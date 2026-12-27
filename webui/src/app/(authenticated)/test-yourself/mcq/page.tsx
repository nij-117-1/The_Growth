import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { McqForm } from "@/features/practice/testing-portal/components/forms/McqForm";

export const metadata: Metadata = {
  title: "MCQ Generator | Test yourself",
  description: "Generate multiple-choice questions on any topic with answers and explanations.",
};

export default function McqRoutePage() {
  return (
    <>
      <SetPageTitle title="MCQ Generator" />
      <ToolSessions toolId="practice.testing-portal.mcq" label="MCQ set" picker description={metadata.description}>
        <McqForm />
      </ToolSessions>
    </>
  );
}
