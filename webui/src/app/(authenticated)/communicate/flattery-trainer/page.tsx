import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { FlatteryTrainerPage } from "@/features/practice/flattery-trainer/components/FlatteryTrainerPage";

export const metadata: Metadata = {
  title: "Flattery Trainer | Practice",
  description: "Practise compliments that are believed, in a short live conversation with coaching.",
};

export default function FlatteryTrainerRoutePage() {
  return (
    <>
      <SetPageTitle title="Flattery Trainer" />
      <ToolSessions toolId="practice.flattery-trainer" label="moment" picker title="Flattery Trainer" description={metadata.description}>
        <FlatteryTrainerPage />
      </ToolSessions>
    </>
  );
}
