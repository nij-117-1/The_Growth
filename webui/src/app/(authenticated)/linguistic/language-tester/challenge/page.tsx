import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { LanguageQuizFrame } from "@/features/linguistic/language-quiz/components/LanguageQuizFrame";
import { TranslationChallengePage } from "@/features/linguistic/language-tester/components/pages/TranslationChallengePage";

const description = "Translate one real-life line in your own words, then get it corrected and compare it with a model answer.";

export const metadata: Metadata = {
  title: "Translation | Language Quiz",
  description,
};

export default function TranslationChallengeRoutePage() {
  return (
    <>
      <SetPageTitle title="Language Quiz" />
      <LanguageQuizFrame mode="challenge" description={description}>
        <TranslationChallengePage />
      </LanguageQuizFrame>
    </>
  );
}
