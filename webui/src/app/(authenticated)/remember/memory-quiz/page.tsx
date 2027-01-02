import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { loadQuestionBankAction } from "@/features/learning/memory-questions/actions/crud";
import { QuizPage } from "@/features/learning/memory-questions/components/QuizPage";
import { summariseTopics } from "@/features/learning/memory-quiz/lib/topics";
import { ReviewFrame } from "@/features/remember/review/components/ReviewFrame";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Quiz | Review",
  description: "Quiz yourself on your memory questions, chosen at random from the ones due for review.",
};

export default async function MemoryQuizRoutePage({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string | string[] }>;
}) {
  const [{ questions, asOf }, { topic }] = await Promise.all([loadQuestionBankAction(), searchParams]);
  const label = typeof topic === "string" && topic.length <= 80 ? topic : undefined;
  // Topic counts use the same server clock as the bank, so "due" matches what the quiz picks.
  const bank = summariseTopics(questions, asOf);

  return (
    <>
      <SetPageTitle title="Review" />
      <ReviewFrame mode="quiz" description={metadata.description ?? ""}>
        {/* The key restarts the quiz when the topic changes. */}
        <QuizPage key={label ?? ""} topic={label} initialBank={bank} />
      </ReviewFrame>
    </>
  );
}
