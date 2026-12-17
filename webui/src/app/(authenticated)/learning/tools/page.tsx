import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ToolsDirectory } from "@/features/learning/components/ToolsDirectory";
import { learningSections } from "@/features/learning/lib/learning-sections";

export const metadata: Metadata = {
  title: "Learning Tools",
  description: "AI-powered tools for explaining, simplifying, memorizing, and mastering any topic.",
};

export default function LearningToolsPage() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 sm:space-y-8">
      <SetPageTitle title="Learning Tools" />

      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Learning Tools</h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Every Learning tool, grouped as in the sidebar. Pick a group to jump to it, or open any tool directly.
        </p>
      </header>

      <ToolsDirectory sections={learningSections} />
    </div>
  );
}
