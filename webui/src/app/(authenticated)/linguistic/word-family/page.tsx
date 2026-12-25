import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { WordFamilyPage } from "@/features/linguistic/word-family/components/WordFamilyPage";

export const metadata: Metadata = {
  title: "Word Family | Linguistic",
  description: "A word, its root, and the words related to it.",
};

export default function WordFamilyRoutePage() {
  return (
    <>
      <SetPageTitle title="Word Family" />
      <WordFamilyPage />
    </>
  );
}
