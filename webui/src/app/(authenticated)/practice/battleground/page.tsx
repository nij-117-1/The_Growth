import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { BattlegroundPage } from "@/features/practice/battleground/components/pages/BattlegroundPage";

export const metadata: Metadata = {
  title: "Battleground Simulator | Practice",
  description: "Set up a tactical battle, then face an adversary that learns your patterns and adjudicates every move.",
};

export default function BattlegroundRoutePage() {
  return (
    <>
      <SetPageTitle title="Battleground Simulator" />
      <ToolSessions toolId="practice.battleground" label="battleground" picker>
        <BattlegroundPage />
      </ToolSessions>
    </>
  );
}
