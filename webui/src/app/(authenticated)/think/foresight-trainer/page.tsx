import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ForesightTrainerPage } from "@/features/practice/foresight-trainer/components/pages/ForesightTrainerPage";

export const metadata: Metadata = {
  title: "Foresight Trainer | Practice",
  description: "Practise seeing consequences before they happen: decide, explain why, and learn what you missed.",
};

export default function ForesightTrainerRoutePage() {
  return (
    <>
      <SetPageTitle title="Foresight Trainer" />
      <ToolSessions toolId="practice.foresight-trainer" label="scenario" picker openOnlySession title="Foresight Trainer" description={metadata.description}>
        <ForesightTrainerPage />
      </ToolSessions>
    </>
  );
}
