import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ToolsSearchDirectory } from "./ToolsSearchDirectory";
import { learningSections } from "@/features/learning/lib/learning-sections";

export const metadata: Metadata = {
  title: "Learning Tools",
  description: "Every Learning tool in one directory: plan, learn, choose what is next, remember, and build.",
};

export default function LearningToolsPage() {
  const toolCount = learningSections.reduce((total, section) => total + section.tools.length, 0);
  const groupCount = learningSections.filter((section) => section.label).length;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 sm:space-y-8">
      <SetPageTitle title="Learning Tools" />

      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Learning Tools</h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Every Learning tool, grouped as in the sidebar. Pick a group to jump to it, or open any tool directly.
        </p>
        <p className="text-sm font-medium text-muted-foreground">
          {toolCount} {toolCount === 1 ? "tool" : "tools"} in {groupCount} {groupCount === 1 ? "group" : "groups"}
        </p>
      </header>

      <ToolsSearchDirectory />
    </div>
  );
}
