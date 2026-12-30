import { Metadata } from "next";
import { Dumbbell } from "lucide-react";
import { PageHeader } from "@/features/common/components/page-header";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { PracticePicker } from "@/features/practice/hub/PracticePicker";

export const metadata: Metadata = {
  title: "Practice",
  description: "Generate practice questions, grade your performance, and train reasoning, communication, and simulation skills with AI feedback.",
};

export default function PracticePage() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <SetPageTitle title="Practice" />
      <PageHeader
        icon={Dumbbell}
        title="Practice"
        description="Rehearse before it counts. Search for what you want to get better at, then get AI feedback on your attempt."
      />
      <PracticePicker />
    </div>
  );
}
