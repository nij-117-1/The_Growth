import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { DailyLessonFrame } from "@/features/linguistic/daily-lesson/components/DailyLessonFrame";
import { SentenceOfTheDayPage } from "@/features/linguistic/sentence-of-the-day/components/pages/SentenceOfTheDayPage";
import { getSentenceHistoryForCurrentUser } from "@/features/linguistic/sentence-of-the-day/lib/history";

const DESCRIPTION = "One sentence a day: hear it, understand it, and say it from memory.";

export const metadata: Metadata = {
  title: "Sentence of the Day | Daily Lesson",
  description: DESCRIPTION,
};

export default async function SentenceOfTheDayRoutePage() {
  // A damaged history file must not take the whole tool down.
  const history = await getSentenceHistoryForCurrentUser().catch((error: unknown) => {
    console.error("[sentence-of-the-day] Could not read history:", error);
    return [];
  });
  return (
    <>
      <SetPageTitle title="Daily Lesson" />
      <DailyLessonFrame mode="sentence" description={DESCRIPTION}>
        <SentenceOfTheDayPage history={history} />
      </DailyLessonFrame>
    </>
  );
}
