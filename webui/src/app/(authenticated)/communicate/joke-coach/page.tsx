import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { SpeakingFrame } from "@/features/communicate/speaking/components/SpeakingFrame";
import { JokeCoachPage } from "@/features/practice/joke-coach/components/pages/JokeCoachPage";

export const metadata: Metadata = {
  title: "Joke Coach | Speaking",
  description: "Make your joke land: see what to fix, get a stronger version, and practise telling it.",
};

export default function JokeCoachRoutePage() {
  return (
    <>
      <SetPageTitle title="Speaking" />
      <ToolSessions toolId="practice.joke-coach" label="joke">
        <SpeakingFrame mode="joke" description={metadata.description ?? ""}>
          <JokeCoachPage />
        </SpeakingFrame>
      </ToolSessions>
    </>
  );
}
