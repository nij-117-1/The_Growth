import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { PuzzlePage } from "@/features/practice/puzzle/components/pages/PuzzlePage";

export const metadata: Metadata = {
  title: "Puzzle Generator | Practice",
  description: "Train your logical thinking with personalised puzzles, hints, and an evaluation of your reasoning.",
};

export default function PuzzleRoutePage() {
  return (
    <>
      <SetPageTitle title="Puzzle Generator" />
      <ToolSessions toolId="practice.puzzle" label="puzzle" picker>
        <PuzzlePage />
      </ToolSessions>
    </>
  );
}
