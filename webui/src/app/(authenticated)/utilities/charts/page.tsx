import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ChartsPage } from "@/features/utilities/charts/components/pages/ChartsPage";

export const metadata: Metadata = {
  title: "Chart.js Generator | Tools",
  description: "Turn your numbers into a chart you can download or paste into a web page.",
};

export default function ChartsRoutePage() {
  return (
    <>
      <SetPageTitle title="Chart.js Generator" />
      <ToolSessions toolId="tools.charts" label="chart" picker>
        <ChartsPage />
      </ToolSessions>
    </>
  );
}
