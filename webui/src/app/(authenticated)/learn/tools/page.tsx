import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ToolsSearchDirectory } from "./ToolsSearchDirectory";

export const metadata: Metadata = {
  title: "Learning Tools",
  description: "Every Learning tool in one directory: plan, learn, choose what is next, remember, and build.",
};

export default function LearningToolsPage() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 sm:space-y-8">
      <SetPageTitle title="Learning Tools" />

      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Learning Tools</h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Find the right tool for what you want to do right now.
        </p>
      </header>

      <ToolsSearchDirectory />
    </div>
  );
}
