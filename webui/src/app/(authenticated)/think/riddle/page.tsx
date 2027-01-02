import { Metadata } from "next";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { LogicGamesFrame } from "@/features/practice/logic-games/components/LogicGamesFrame";
import { loadLogicPlaces } from "@/features/practice/logic-games/lib/place.server";
import { RiddlePage } from "@/features/practice/riddle/components/pages/RiddlePage";

export const metadata: Metadata = {
  title: "Riddle Generator | Practice",
  description: "Practise thinking sideways with riddles, hints when you are stuck, and feedback on every guess.",
};

const SESSION_ID = /^[\w-]{1,64}$/;

export default async function RiddleRoutePage({ searchParams }: PageProps<"/think/riddle">) {
  const { username } = await validateIdentity();
  const places = await loadLogicPlaces(username);
  const { session } = await searchParams;
  const initialSessionId = typeof session === "string" && SESSION_ID.test(session) ? session : undefined;
  return (
    <>
      <SetPageTitle title="Riddle Generator" />
      {/* No picker: the page opens on the last riddle. Other sessions are in the session switcher. */}
      <ToolSessions toolId="practice.riddle" label="riddle" places={places} initialSessionId={initialSessionId}>
        <LogicGamesFrame mode="riddle" description={metadata.description ?? ""}>
          <RiddlePage />
        </LogicGamesFrame>
      </ToolSessions>
    </>
  );
}
