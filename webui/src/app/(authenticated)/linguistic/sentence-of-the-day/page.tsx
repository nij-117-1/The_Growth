import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { SentenceOfTheDayPage } from "@/features/linguistic/sentence-of-the-day/components/pages/SentenceOfTheDayPage";
import { getSentenceHistoryForCurrentUser } from "@/features/linguistic/sentence-of-the-day/lib/history";

export const metadata: Metadata = {
  title: "Sentence of the Day | Linguistic",
  description: "One sentence a day: hear it, understand it, and say it from memory.",
};

export default async function SentenceOfTheDayRoutePage() {
  // A damaged history file must not take the whole tool down.
  const history = await getSentenceHistoryForCurrentUser().catch((error: unknown) => {
    console.error("[sentence-of-the-day] Could not read history:", error);
    return [];
  });
  return (
    <>
      <SetPageTitle title="Sentence of the Day" />
      <SentenceOfTheDayPage history={history} />
    </>
  );
}
