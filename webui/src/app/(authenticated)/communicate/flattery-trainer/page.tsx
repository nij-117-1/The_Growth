import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ConversationsFrame } from "@/features/communicate/conversations/components/ConversationsFrame";
import { FlatteryTrainerPage } from "@/features/practice/flattery-trainer/components/FlatteryTrainerPage";

export const metadata: Metadata = {
  title: "Compliments | Conversations",
  description: "Practise compliments that are believed, in a short live conversation with coaching.",
};

export default function FlatteryTrainerRoutePage() {
  return (
    <>
      <SetPageTitle title="Conversations" />
      <ToolSessions toolId="practice.flattery-trainer" label="moment">
        <ConversationsFrame mode="compliments" description={metadata.description ?? ""}>
          <FlatteryTrainerPage />
        </ConversationsFrame>
      </ToolSessions>
    </>
  );
}
