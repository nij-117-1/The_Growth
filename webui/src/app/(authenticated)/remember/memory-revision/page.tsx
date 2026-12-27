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
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <SetPageTitle title="Spaced Revision" />
      <header className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Spaced Revision</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Test yourself on saved sets and quiz questions just before you would forget them.
        </p>
      </header>
      <TodayView queue={queue} setsTotal={sets.length} questions={questions} />
    </div>
  );
}
