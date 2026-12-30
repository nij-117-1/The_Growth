import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { DebatePage } from "@/features/practice/debate/components/pages/DebatePage";

export const metadata: Metadata = {
  title: "Debate Engine | Practice",
  description: "Practise defending a position against an AI opponent and get a judge's verdict.",
};

export default function DebateRoutePage() {
  return (
    <>
      <SetPageTitle title="Debate Engine" />
      <ToolSessions toolId="practice.debate" label="debate" picker openOnlySession title="Debate Engine" description={metadata.description}>
        <DebatePage />
      </ToolSessions>
    </>
  );
}
