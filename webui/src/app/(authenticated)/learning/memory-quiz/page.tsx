import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { QuizPage } from "@/features/learning/memory-questions/components/QuizPage";

export const metadata: Metadata = {
  title: "Memory Quiz | Learning",
  description: "Quiz yourself on your memory questions, chosen at random from the ones due for review.",
};

export default async function MemoryQuizRoutePage({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string | string[] }>;
}) {
  const { topic } = await searchParams;
  const label = typeof topic === "string" && topic.length <= 80 ? topic : undefined;

  return (
    <>
      <SetPageTitle title="Memory Quiz" />
      {/* The key restarts the quiz when the topic changes. */}
      <QuizPage key={label ?? ""} topic={label} />
    </>
  );
}
