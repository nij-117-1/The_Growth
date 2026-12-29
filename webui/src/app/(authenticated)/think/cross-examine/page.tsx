import type { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { CrossExaminePage } from "@/features/practice/cross-examine/components/CrossExaminePage";

export const metadata: Metadata = {
  title: "Cross-Examine | Think",
  description: "Question three witnesses, find the liar, and tell a lie from an honest mistake.",
};

export default function CrossExamineRoutePage() {
  return (
    <>
      <SetPageTitle title="Cross-Examine" />
      <ToolSessions toolId="practice.cross-examine" label="interview" picker description={metadata.description}>
        <CrossExaminePage />
      </ToolSessions>
    </>
  );
}
