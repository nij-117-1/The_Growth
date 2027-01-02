import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { DiagramPage } from "@/features/utilities/diagram/components/pages/DiagramPage";
import { DiagramsAndChartsFrame } from "@/features/general/diagrams-and-charts/components/DiagramsAndChartsFrame";

const DESCRIPTION = "Describe a process or system in words and get an editable diagram.";

export const metadata: Metadata = {
  title: "Diagram | Diagrams and Charts",
  description: DESCRIPTION,
};

export default function DiagramRoutePage() {
  return (
    <>
      <SetPageTitle title="Diagrams and Charts" />
      <DiagramsAndChartsFrame mode="diagram" description={DESCRIPTION}>
        <ToolSessions toolId="tools.diagram" label="diagram">
          <DiagramPage />
        </ToolSessions>
      </DiagramsAndChartsFrame>
    </>
  );
}
