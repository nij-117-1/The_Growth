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

export default async function MemoryQuestionsRoutePage({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string | string[] }>;
}) {
  const [{ questions, asOf }, { topic }] = await Promise.all([loadQuestionBankAction(), searchParams]);
  // A ?topic= link fills the generate form. Nothing is generated until the person asks.
  const initialTopic = typeof topic === "string" ? topic.trim().slice(0, 200) : "";

  return (
    <>
      <SetPageTitle title="Memory" />
      <QuestionBankPage key={initialTopic} initialQuestions={questions} asOf={asOf} initialTopic={initialTopic} />
    </>
  );
}
