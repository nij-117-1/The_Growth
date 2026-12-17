import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ToolsDirectory } from "@/features/learning/components/ToolsDirectory";
import { practiceSections } from "@/features/practice/lib/practice-sections";

export const metadata: Metadata = {
  title: "Practice",
  description: "Generate practice questions, grade your performance, and train reasoning, communication, and simulation skills with AI feedback.",
};

export default function PracticePage() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 sm:space-y-8">
      <SetPageTitle title="Practice" />

      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Practice</h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Test yourself with generated questions, get subject-matter-expert answers, and train your
          reasoning, communication, and strategic thinking with AI-powered simulations.
        </p>
      </header>

      <ToolsDirectory sections={practiceSections} />
    </div>
  );
}
