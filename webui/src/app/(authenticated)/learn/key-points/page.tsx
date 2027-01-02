import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { LearnATopicFrame } from "@/features/learn/learn-a-topic/components/LearnATopicFrame";
import { KeyPointsPage, KEY_POINTS_TOOL_ID } from "@/features/learning/key-points/components/KeyPointsPage";

export const metadata: Metadata = {
  title: "Key Points | Learn a topic",
  description: "See the main points of a topic first, then expand only the ones you want explained.",
};

export default function KeyPointsRoute() {
  return (
    <>
      <SetPageTitle title="Learn a topic" />
      <ToolSessions toolId={KEY_POINTS_TOOL_ID} label="key points">
        <LearnATopicFrame mode="key-points" description={metadata.description ?? ""}>
          <KeyPointsPage />
        </LearnATopicFrame>
      </ToolSessions>
    </>
  );
}
