import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { PracticePicker } from "@/features/practice/hub/PracticePicker";

export const metadata: Metadata = {
  title: "Practice",
  description: "Generate practice questions, grade your performance, and train reasoning, communication, and simulation skills with AI feedback.",
};

export default function PracticePage() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-5">
      <SetPageTitle title="Practice" />

      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Practice</h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Rehearse before it counts. Pick what you want to get better at and get AI feedback on your attempt.
        </p>
      </header>

      <PracticePicker />
    </div>
  );
}
