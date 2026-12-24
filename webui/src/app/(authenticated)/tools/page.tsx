import Link from "next/link";
import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ToolsDirectory } from "@/features/learning/components/ToolsDirectory";
import { toolsSections } from "@/features/tools/lib/tools-sections";

export const metadata: Metadata = {
  title: "Tools",
  description: "Helpers for images, writing, diagrams, charts, notes, speech, search, feeds, and food checks.",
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
          {toolCount} tools in {groupCount} groups: images and diagrams, writing and content checks, chat, notes, speech,
          search, feeds, and food. Pick a group below.
        </p>
        <p className="text-sm sm:text-base">
          New here?{" "}
          <Link
            href="/tools/brain-dump"
            className="inline-flex min-h-11 items-center font-medium text-foreground underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-0"
          >
            Start with Brain Dump
          </Link>
        </p>
      </header>

      <ToolsDirectory sections={toolsSections} compactOnPhone />
    </div>
  );
}
