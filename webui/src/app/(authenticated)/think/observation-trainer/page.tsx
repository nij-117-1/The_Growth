import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ObservationTrainerPage } from "@/features/practice/observation-trainer/components/pages/ObservationTrainerPage";

export const metadata: Metadata = {
  title: "Observation Trainer | Practice",
  description: "Train your eye: look at a picture, write what you noticed, then see what you missed.",
};

export default function ObservationTrainerRoutePage() {
  return (
    <>
      <SetPageTitle title="Observation Trainer" />
      <ToolSessions toolId="practice.observation-trainer" label="exercise" picker title="Observation Trainer" description={metadata.description}>
        <ObservationTrainerPage />
      </ToolSessions>
    </>
  );
}
