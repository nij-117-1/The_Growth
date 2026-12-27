import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { PuzzlePage } from "@/features/practice/puzzle/components/pages/PuzzlePage";

export const metadata: Metadata = {
  title: "Puzzle Generator | Practice",
  description: "Sharpen your reasoning with a fresh puzzle, hints when you are stuck, and feedback on your logic.",
};

export default function PuzzleRoutePage() {
  return (
    <>
      <SetPageTitle title="Puzzle Generator" />
      <ToolSessions toolId="practice.puzzle" label="puzzle" picker title="Puzzle Generator" description={metadata.description}>
        <PuzzlePage />
      </ToolSessions>
    </>
  );
}
