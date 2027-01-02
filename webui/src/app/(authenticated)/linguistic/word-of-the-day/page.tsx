import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { DailyLessonFrame } from "@/features/linguistic/daily-lesson/components/DailyLessonFrame";
import { WordOfTheDayPage } from "@/features/linguistic/word-of-the-day/components/pages/WordOfTheDayPage";
import { getPastWordsForCurrentUser } from "@/features/linguistic/word-of-the-day/lib/daily-store";

const DESCRIPTION = "Learn one word a day: hear it, understand it, use it, and recall it later.";

export const metadata: Metadata = {
  title: "Word of the Day | Daily Lesson",
  description: DESCRIPTION,
};

export default async function WordOfTheDayRoutePage() {
  // A damaged store must not take the page down; today's word still works without the list.
  const pastWords = await getPastWordsForCurrentUser().catch((error) => {
    console.error("[word-of-the-day] Could not load past words:", error);
    return [];
  });
  return (
    <>
      <SetPageTitle title="Daily Lesson" />
      <DailyLessonFrame mode="word" description={DESCRIPTION}>
        <WordOfTheDayPage pastWords={pastWords} />
      </DailyLessonFrame>
    </>
  );
}
