import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ChartsPage } from "@/features/utilities/charts/components/pages/ChartsPage";
import { DiagramsAndChartsFrame } from "@/features/general/diagrams-and-charts/components/DiagramsAndChartsFrame";

const DESCRIPTION = "Turn your numbers into a chart you can download or paste into a web page.";

export const metadata: Metadata = {
  title: "Charts | Diagrams and Charts",
  description: DESCRIPTION,
};

export default function ChartsRoutePage() {
  return (
    <>
      <SetPageTitle title="Diagrams and Charts" />
      <DiagramsAndChartsFrame mode="charts" description={DESCRIPTION}>
        <ToolSessions toolId="tools.charts" label="chart">
          <ChartsPage />
        </ToolSessions>
      </DiagramsAndChartsFrame>
    </>
  );
}
