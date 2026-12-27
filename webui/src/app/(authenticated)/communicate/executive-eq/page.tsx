import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ExecutiveEqPage } from "@/features/practice/executive-eq/components/pages/ExecutiveEqPage";

export const metadata: Metadata = {
  title: "Executive EQ Simulator | Practice",
  description: "Practise saying hard things tactfully in a simulated senior meeting, with private coaching.",
};

export default function ExecutiveEqRoutePage() {
  return (
    <>
      <SetPageTitle title="Executive EQ Simulator" />
      <ToolSessions toolId="practice.executive-eq" label="Executive EQ" picker title="Executive EQ Simulator" description={metadata.description}>
        <ExecutiveEqPage />
      </ToolSessions>
    </>
  );
}
