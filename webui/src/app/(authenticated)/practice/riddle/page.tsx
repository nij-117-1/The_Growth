import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { RiddlePage } from "@/features/practice/riddle/components/pages/RiddlePage";

export const metadata: Metadata = {
  title: "Riddle Generator | Practice",
  description: "Hone lateral thinking with riddles and get evaluated on how you crack them.",
};

export default function RiddleRoutePage() {
  return (
    <>
      <SetPageTitle title="Riddle Generator" />
      <ToolSessions toolId="practice.riddle" label="riddle" picker>
        <RiddlePage />
      </ToolSessions>
    </>
  );
}
