import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ExecutiveEqPage } from "@/features/practice/executive-eq/components/pages/ExecutiveEqPage";

export const metadata: Metadata = {
  title: "Executive EQ Simulator | Practice",
  description: "Reply with subtext to a senior counterpart in a high-stakes meeting, then get coach feedback on your EQ.",
};

export default function ExecutiveEqRoutePage() {
  return (
    <>
      <SetPageTitle title="Executive EQ Simulator" />
      <ToolSessions toolId="practice.executive-eq" label="executive-eq" picker>
        <ExecutiveEqPage />
      </ToolSessions>
    </>
  );
}
