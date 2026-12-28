import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { DiagramPage } from "@/features/utilities/diagram/components/pages/DiagramPage";

export const metadata: Metadata = {
  title: "Diagram Generator | Tools",
  description: "Describe a process or system in words and get an editable diagram.",
};

export default function DiagramRoutePage() {
  return (
    <>
      <SetPageTitle title="Diagram Generator" />
      <ToolSessions toolId="tools.diagram" label="diagram" picker>
        <DiagramPage />
      </ToolSessions>
    </>
  );
}
