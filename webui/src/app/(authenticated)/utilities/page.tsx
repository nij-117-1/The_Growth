import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ToolsDirectory } from "@/features/learning/components/ToolsDirectory";
import { utilitiesSections } from "@/features/utilities/lib/utilities-sections";

export const metadata: Metadata = {
  title: "Utilities",
  description: "Helpers for search, diagrams, charts, files, speech, feeds, and AI-text checks.",
};

export default function UtilitiesPage() {
  const utilityCount = utilitiesSections.reduce((total, section) => total + section.tools.length, 0);
  const groupCount = utilitiesSections.filter((section) => section.label).length;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 sm:space-y-8">
      <SetPageTitle title="Utilities" />

      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Utilities</h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          {utilityCount} utilities in {groupCount} groups: visuals, content, speech, search, and reading. Pick a group below.
        </p>
      </header>

      <ToolsDirectory sections={utilitiesSections} compactOnPhone />
    </div>
  );
}
