import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { SpeakingFrame } from "@/features/communicate/speaking/components/SpeakingFrame";
import { ClarityTrainerPage } from "@/features/practice/clarity-trainer/components/pages/ClarityTrainerPage";

export const metadata: Metadata = {
  title: "Say It Straight | Speaking",
  description: "Make your point first, in fewer words: rehearse a work situation and see what to cut.",
};

export default function ClarityTrainerRoutePage() {
  return (
    <>
      <SetPageTitle title="Speaking" />
      <ToolSessions toolId="practice.clarity-trainer" label="practice">
        <SpeakingFrame mode="clarity" description={metadata.description ?? ""}>
          <ClarityTrainerPage />
        </SpeakingFrame>
      </ToolSessions>
    </>
  );
}
