import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { ExplainToolPage } from "@/features/learning/explainer/components/pages/ExplainToolPage";

export const metadata: Metadata = {
  title: "Quick Explain | Explainer",
  description: "Get a structured explanation of any topic, tuned to your expertise level.",
};

export default function ExplainRoutePage() {
  return (
    <>
      <SetPageTitle title="Quick Explain" />
      <ToolSessions toolId="learning.explainer.explain" label="explanation" picker>
        <ExplainToolPage />
      </ToolSessions>
    </>
  );
}
