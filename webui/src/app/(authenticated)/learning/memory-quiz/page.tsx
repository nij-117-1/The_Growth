import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { QuizPage } from "@/features/learning/memory-questions/components/QuizPage";

export const metadata: Metadata = {
  title: "Memory Quiz | Learning",
  description: "Quiz yourself on your memory questions, chosen at random from the ones due for review.",
};

export default function MemoryQuizRoutePage() {
  return (
    <>
      <SetPageTitle title="Memory Quiz" />
      <QuizPage />
    </>
  );
}
