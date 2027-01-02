import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ScenariosFrame } from "@/features/practice/scenarios/components/ScenariosFrame";
import { ForesightTrainerPage } from "@/features/practice/foresight-trainer/components/pages/ForesightTrainerPage";

export const metadata: Metadata = {
  title: "Foresight | Scenarios",
  description: "Practise seeing consequences before they happen: decide, explain why, and learn what you missed.",
};

export default function ForesightTrainerRoutePage() {
  return (
    <>
      <SetPageTitle title="Scenarios" />
      <ToolSessions toolId="practice.foresight-trainer" label="scenario">
        <ScenariosFrame mode="foresight" description={metadata.description ?? ""}>
          <ForesightTrainerPage />
        </ScenariosFrame>
      </ToolSessions>
    </>
  );
}
