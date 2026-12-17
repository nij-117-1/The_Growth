import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ToolsDirectory } from "@/features/learning/components/ToolsDirectory";
import { toolsSections } from "@/features/tools/lib/tools-sections";

export const metadata: Metadata = {
  title: "Tools",
  description: "AI-powered productivity tools: vision, content, diagrams, charts, and more.",
};

export default function ToolsPage() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 sm:space-y-8">
      <SetPageTitle title="Tools" />

      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Tools</h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          AI-powered helpers for converting images, writing content, generating diagrams and charts,
          and checking what is really in your food.
        </p>
      </header>

      <ToolsDirectory sections={toolsSections} />
    </div>
  );
}
