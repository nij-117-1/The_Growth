import type { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { PatternPage } from "@/features/linguistic/patterns/components/PatternPage";
import { PhrasesFrame } from "@/features/linguistic/phrases/components/PhrasesFrame";

export const metadata: Metadata = {
  title: "Sentence Patterns | Phrases",
  description: "Take one sentence pattern and swap words until it comes easily.",
};

export default function PatternsRoutePage() {
  return (
    <>
      <SetPageTitle title="Phrases" />
      <PhrasesFrame mode="patterns" description={metadata.description ?? ""}>
        <PatternPage />
      </PhrasesFrame>
    </>
  );
}
