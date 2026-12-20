import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ClarityTrainerPage } from "@/features/practice/clarity-trainer/components/pages/ClarityTrainerPage";

export const metadata: Metadata = {
  title: "Say It Straight | Practice",
  description: "Practice crisp, direct communication on a realistic scenario and get coach feedback on clarity, tone and length.",
};

export default function ClarityTrainerRoutePage() {
  return (
    <>
      <SetPageTitle title="Say It Straight" />
      <ToolSessions toolId="practice.clarity-trainer" label="session" picker>
        <ClarityTrainerPage />
      </ToolSessions>
    </>
  );
}
