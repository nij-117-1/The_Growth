import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { TranslationChallengePage } from "@/features/linguistic/language-tester/components/pages/TranslationChallengePage";

export const metadata: Metadata = {
  title: "Translation Challenge | Linguistic",
  description: "Translate a real-life line and get your answer corrected.",
};

export default function TranslationChallengeRoutePage() {
  return (
    <>
      <SetPageTitle title="Translation Challenge" />
      <TranslationChallengePage />
    </>
  );
}
