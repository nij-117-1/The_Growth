import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { BattlegroundPage } from "@/features/practice/battleground/components/pages/BattlegroundPage";

export const metadata: Metadata = {
  title: "Battleground Simulator | Practice",
  description: "Practise deciding under pressure against an opponent that adapts, with every move scored and coached.",
};

export default function BattlegroundRoutePage() {
  return (
    <>
      <SetPageTitle title="Battleground Simulator" />
      <ToolSessions toolId="practice.battleground" label="battleground" picker openOnlySession title="Battleground Simulator" description={metadata.description}>
        <BattlegroundPage />
      </ToolSessions>
    </>
  );
}
