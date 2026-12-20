import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { AtozPointerToolPage } from "@/features/learning/explainer/components/pages/AtozPointerToolPage";

export const metadata: Metadata = {
  title: "A-to-Z Roadmap | Explainer",
  description: "Build a structured A-to-Z roadmap with concept pointers for guided learning.",
};

export default function AtozPointerRoutePage() {
  return (
    <>
      <SetPageTitle title="A-to-Z Roadmap" />
      <ToolSessions toolId="learning.explainer.atozpointer" label="roadmap" picker>
        <AtozPointerToolPage />
      </ToolSessions>
    </>
  );
}
