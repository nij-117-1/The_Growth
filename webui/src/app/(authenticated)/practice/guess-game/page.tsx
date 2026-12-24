import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { GuessGamePage } from "@/features/practice/guess-game/components/pages/GuessGamePage";

export const metadata: Metadata = {
  title: "Guess Game | Practice",
  description: "Train deductive thinking: narrow down a hidden answer with yes/no questions and clues.",
};

export default function GuessGameRoutePage() {
  return (
    <>
      <SetPageTitle title="Guess Game" />
      <ToolSessions toolId="practice.guess-game" label="game" picker description={metadata.description}>
        <GuessGamePage />
      </ToolSessions>
    </>
  );
}
