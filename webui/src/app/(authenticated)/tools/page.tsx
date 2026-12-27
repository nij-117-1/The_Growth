import Link from "next/link";
import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ToolsDirectory } from "@/features/learning/components/ToolsDirectory";
import { toolsSections } from "@/features/tools/lib/tools-sections";

export const metadata: Metadata = {
  title: "Tools",
  description: "Helpers for notes, food, recipes, budgets, and everyday tasks. Search, diagrams, files, and speech are under Utilities.",
};

export default function ToolsPage() {
  const toolCount = toolsSections.reduce((total, section) => total + section.tools.length, 0);
  const groupCount = toolsSections.filter((section) => section.label).length;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 sm:space-y-8">
      <SetPageTitle title="Tools" />

      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Tools</h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          {toolCount} tools in {groupCount} groups: food, recipes, and everyday life. Utilities such as search, diagrams,
          and speech are in the Utilities area.
        </p>
        <p className="text-sm sm:text-base">
          New here?{" "}
          <Link
            href="/organise/notes"
            className="inline-flex min-h-11 items-center font-medium text-foreground underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-0"
          >
            Start with Notes
          </Link>
        </p>
      </header>

      <ToolsDirectory sections={toolsSections} compactOnPhone />
    </div>
  );
}
