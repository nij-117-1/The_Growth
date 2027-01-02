import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { LanguageQuizFrame } from "@/features/linguistic/language-quiz/components/LanguageQuizFrame";
import { FibPage } from "@/features/linguistic/language-tester/components/pages/FibPage";

const description = "Practise recalling words, not just recognising them. Type the missing word and learn from each mistake.";

export const metadata: Metadata = {
  title: "Fill in the Blank | Language Quiz",
  description,
};

export default function FibRoutePage() {
  return (
    <>
      <SetPageTitle title="Language Quiz" />
      <LanguageQuizFrame mode="fib" description={description}>
        <FibPage />
      </LanguageQuizFrame>
    </>
  );
}
