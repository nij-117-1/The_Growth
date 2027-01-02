import { Metadata } from "next";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { LogicGamesFrame } from "@/features/practice/logic-games/components/LogicGamesFrame";
import { loadLogicPlaces } from "@/features/practice/logic-games/lib/place.server";
import { GuessGamePage } from "@/features/practice/guess-game/components/pages/GuessGamePage";

export const metadata: Metadata = {
  title: "Guess Game | Practice",
  description: "Train deductive thinking: narrow down a hidden answer with yes/no questions and clues.",
};

export default async function GuessGameRoutePage() {
  const { username } = await validateIdentity();
  const places = await loadLogicPlaces(username);
  return (
    <>
      <SetPageTitle title="Guess Game" />
      {/* No picker: the page opens on the last game, as Riddles and Puzzles do. Other games are in the switcher. */}
      <ToolSessions toolId="practice.guess-game" label="game" places={places}>
        <LogicGamesFrame mode="guess-game" description={metadata.description ?? ""}>
          <GuessGamePage />
        </LogicGamesFrame>
      </ToolSessions>
    </>
  );
}
