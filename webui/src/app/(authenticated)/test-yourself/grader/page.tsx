import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { GraderWorkbench } from "@/features/practice/grader/components/pages/GraderWorkbench";

export const metadata: Metadata = {
  title: "Performance Grader | Practice",
  description: "Score your answer, see what to fix first, and compare it with a stronger one.",
};

export default function GraderRoutePage() {
  return (
    <>
      <SetPageTitle title="Performance Grader" />
      <ToolSessions toolId="practice.grader" label="grading" picker description={metadata.description}>
        <GraderWorkbench />
      </ToolSessions>
    </>
  );
}
