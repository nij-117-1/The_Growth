import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { KeyPointsPage, KEY_POINTS_TOOL_ID } from "@/features/learning/key-points/components/KeyPointsPage";

export const metadata: Metadata = {
  title: "Key Points | Learning",
  description: "See the main points of a topic first, then expand only the ones you want explained.",
};

export default function KeyPointsRoute() {
  return (
    <>
      <SetPageTitle title="Key Points" />
      <ToolSessions toolId={KEY_POINTS_TOOL_ID} label="key points" picker>
        <KeyPointsPage />
      </ToolSessions>
    </>
  );
}
