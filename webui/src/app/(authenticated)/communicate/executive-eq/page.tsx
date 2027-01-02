import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ConversationsFrame } from "@/features/communicate/conversations/components/ConversationsFrame";
import { ExecutiveEqPage } from "@/features/practice/executive-eq/components/pages/ExecutiveEqPage";

export const metadata: Metadata = {
  title: "Senior meeting | Conversations",
  description: "Practise saying hard things tactfully in a simulated senior meeting, with private coaching.",
};

export default function ExecutiveEqRoutePage() {
  return (
    <>
      <SetPageTitle title="Conversations" />
      <ToolSessions toolId="practice.executive-eq" label="Executive EQ">
        <ConversationsFrame mode="senior" description={metadata.description ?? ""}>
          <ExecutiveEqPage />
        </ConversationsFrame>
      </ToolSessions>
    </>
  );
}
