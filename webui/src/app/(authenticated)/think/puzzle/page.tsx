import { Metadata } from "next";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { LogicGamesFrame } from "@/features/practice/logic-games/components/LogicGamesFrame";
import { loadLogicPlaces } from "@/features/practice/logic-games/lib/place.server";
import { PuzzlePage } from "@/features/practice/puzzle/components/pages/PuzzlePage";

export const metadata: Metadata = {
  title: "Puzzle Generator | Practice",
  description: "Sharpen your reasoning with a fresh puzzle, hints when you are stuck, and feedback on your logic.",
};

export default async function PuzzleRoutePage() {
  const { username } = await validateIdentity();
  const places = await loadLogicPlaces(username);
  return (
    <>
      <SetPageTitle title="Puzzle Generator" />
      <ToolSessions toolId="practice.puzzle" label="puzzle session" places={places}>
        <LogicGamesFrame mode="puzzle" description={metadata.description ?? ""}>
          <PuzzlePage />
        </LogicGamesFrame>
      </ToolSessions>
    </>
  );
}
