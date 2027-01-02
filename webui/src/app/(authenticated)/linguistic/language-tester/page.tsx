import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { LanguageQuizFrame } from "@/features/linguistic/language-quiz/components/LanguageQuizFrame";
import { LanguageTesterPage } from "@/features/linguistic/language-tester/components/pages/LanguageTesterPage";

const description = "Check what you know at your level. Answer questions about a real situation, then see why each answer is right.";

export const metadata: Metadata = {
  title: "Quiz | Language Quiz",
  description,
};

export default function LanguageTesterRoutePage() {
  return (
    <>
      <SetPageTitle title="Language Quiz" />
      <LanguageQuizFrame mode="quiz" description={description}>
        <LanguageTesterPage />
      </LanguageQuizFrame>
    </>
  );
}
