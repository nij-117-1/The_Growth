import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { loadQuestionBankAction } from "@/features/learning/memory-questions/actions/crud";
import { QuestionBankPage } from "@/features/learning/memory-questions/components/QuestionBankPage";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Question Bank | Learning",
  description: "Generate memory recall questions from your content and review them in your bank.",
};

export default async function MemoryQuestionsRoutePage() {
  const { questions, asOf } = await loadQuestionBankAction();

  return (
    <>
      <SetPageTitle title="Question Bank" />
      <QuestionBankPage initialQuestions={questions} asOf={asOf} />
    </>
  );
}
