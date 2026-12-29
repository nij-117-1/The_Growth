import type { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { CaseFilePage } from "@/features/practice/deduction/components/CaseFilePage";

export const metadata: Metadata = {
  title: "Case File | Think",
  description: "Train deduction: judge what cluttered evidence really shows, and pin your proof.",
};

export default function DeductionRoutePage() {
  return (
    <>
      <SetPageTitle title="Case File" />
      <ToolSessions toolId="practice.deduction" label="deduction" picker description={metadata.description}>
        <CaseFilePage />
      </ToolSessions>
    </>
  );
}
