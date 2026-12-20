import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SocraticToolPage } from "@/features/learning/explainer/components/pages/SocraticToolPage";

export const metadata: Metadata = {
  title: "Socratic Mentor | Explainer",
  description: "Guided questions and hints that lead you to the crux of a topic, without giving the answer away.",
};

export default function SocraticRoutePage() {
  return (
    <>
      <SetPageTitle title="Socratic Mentor" />
      <ToolSessions toolId="learning.explainer.socratic" label="dialogue" picker>
        <SocraticToolPage />
      </ToolSessions>
    </>
  );
}
