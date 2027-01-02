import type { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { DetectiveFrame } from "@/features/practice/detective/components/DetectiveFrame";
import { CaseFilePage } from "@/features/practice/deduction/components/CaseFilePage";

export const metadata: Metadata = {
  title: "Case File | Detective",
  description: "Train deduction: judge what cluttered evidence really shows, and pin your proof.",
};

export default function DeductionRoutePage() {
  return (
    <>
      <SetPageTitle title="Detective" />
      <ToolSessions toolId="practice.deduction" label="deduction">
        <DetectiveFrame mode="case-file" description={metadata.description ?? ""}>
          <CaseFilePage />
        </DetectiveFrame>
      </ToolSessions>
    </>
  );
}
