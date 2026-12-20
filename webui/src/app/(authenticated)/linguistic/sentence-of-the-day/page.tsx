import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { SentenceOfTheDayPage } from "@/features/linguistic/sentence-of-the-day/components/pages/SentenceOfTheDayPage";
import { getSentenceHistoryForCurrentUser } from "@/features/linguistic/sentence-of-the-day/lib/history";

export const metadata: Metadata = {
  title: "Sentence of the Day | Linguistic",
  description: "Discover the daily featured sentence in a target language with grammar, culture, and variations.",
};

export default async function SentenceOfTheDayRoutePage() {
  const history = await getSentenceHistoryForCurrentUser();
  return (
    <>
      <SetPageTitle title="Sentence of the Day" />
      <SentenceOfTheDayPage history={history} />
    </>
  );
}
