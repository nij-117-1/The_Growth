import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ScenariosFrame } from "@/features/practice/scenarios/components/ScenariosFrame";
import { BattlegroundPage } from "@/features/practice/battleground/components/pages/BattlegroundPage";

export const metadata: Metadata = {
  title: "Battleground | Scenarios",
  description: "Practise deciding under pressure against an opponent that adapts, with every move scored and coached.",
};

export default function BattlegroundRoutePage() {
  return (
    <>
      <SetPageTitle title="Scenarios" />
      <ToolSessions toolId="practice.battleground" label="battleground">
        <ScenariosFrame mode="battleground" description={metadata.description ?? ""}>
          <BattlegroundPage />
        </ScenariosFrame>
      </ToolSessions>
    </>
  );
}
