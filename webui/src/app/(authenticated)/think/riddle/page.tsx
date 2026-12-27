import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { RiddlePage } from "@/features/practice/riddle/components/pages/RiddlePage";

export const metadata: Metadata = {
  title: "Riddle Generator | Practice",
  description: "Practise thinking sideways with riddles, hints when you are stuck, and feedback on every guess.",
};

export default function RiddleRoutePage() {
  return (
    <>
      <SetPageTitle title="Riddle Generator" />
      <ToolSessions toolId="practice.riddle" label="riddle" picker title="Riddle Generator" description={metadata.description}>
        <RiddlePage />
      </ToolSessions>
    </>
  );
}
