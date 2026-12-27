import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ClarityTrainerPage } from "@/features/practice/clarity-trainer/components/pages/ClarityTrainerPage";

export const metadata: Metadata = {
  title: "Say It Straight | Practice",
  description: "Make your point first, in fewer words: rehearse a work situation and see what to cut.",
};

export default function ClarityTrainerRoutePage() {
  return (
    <>
      <SetPageTitle title="Say It Straight" />
      <ToolSessions toolId="practice.clarity-trainer" label="practice" picker title="Say It Straight" description={metadata.description}>
        <ClarityTrainerPage />
      </ToolSessions>
    </>
  );
}
