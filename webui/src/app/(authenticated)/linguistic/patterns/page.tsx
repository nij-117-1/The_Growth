import type { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { PatternPage } from "@/features/linguistic/patterns/components/PatternPage";

export const metadata: Metadata = {
  title: "Pattern Drill | Linguistic",
  description: "Take one sentence pattern and swap words until it comes easily.",
};

export default function PatternsRoutePage() {
  return (
    <>
      <SetPageTitle title="Pattern Drill" />
      <PatternPage />
    </>
  );
}
