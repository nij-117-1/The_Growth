import type { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { DetectiveFrame } from "@/features/practice/detective/components/DetectiveFrame";
import { CrossExaminePage } from "@/features/practice/cross-examine/components/CrossExaminePage";

export const metadata: Metadata = {
  title: "Cross-Examine | Detective",
  description: "Question three witnesses, find the liar, and tell a lie from an honest mistake.",
};

export default function CrossExamineRoutePage() {
  return (
    <>
      <SetPageTitle title="Detective" />
      <ToolSessions toolId="practice.cross-examine" label="interview">
        <DetectiveFrame mode="cross-examine" description={metadata.description ?? ""}>
          <CrossExaminePage />
        </DetectiveFrame>
      </ToolSessions>
    </>
  );
}
