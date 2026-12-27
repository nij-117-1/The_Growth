import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { TodayView } from "@/features/learning/memory/components/TodayView";
import { loadQuestionBankAction } from "@/features/learning/memory-questions/actions/crud";
import { loadDueQueueAction, loadMemorySetsAction } from "@/features/learning/memory-revision/actions/crud";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Today | Memory",
  description: "Saved sets and quiz questions that are due for review.",
};

export default async function MemoryTodayPage() {
  const [queue, { sets }, { questions }] = await Promise.all([
    loadDueQueueAction(),
    loadMemorySetsAction(),
    loadQuestionBankAction(),
  ]);

  return (
    <>
      <SetPageTitle title="Memory" />
      <TodayView queue={queue} setsTotal={sets.length} questions={questions} />
    </>
  );
}
