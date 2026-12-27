import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { JokeCoachPage } from "@/features/practice/joke-coach/components/pages/JokeCoachPage";

export const metadata: Metadata = {
  title: "Joke Coach | Practice",
  description: "Make your joke land: see what to fix, get a stronger version, and practise telling it.",
};

export default function JokeCoachRoutePage() {
  return (
    <>
      <SetPageTitle title="Joke Coach" />
      <ToolSessions toolId="practice.joke-coach" label="joke" picker title="Joke Coach" description={metadata.description}>
        <JokeCoachPage />
      </ToolSessions>
    </>
  );
}
