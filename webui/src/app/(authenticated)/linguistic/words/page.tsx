import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { MyWordsPage } from "@/features/linguistic/words/components/MyWordsPage";
import { getWordsForCurrentUser } from "@/features/linguistic/words/lib/words-store";

export const metadata: Metadata = {
  title: "My Words | Linguistic",
  description: "Review the words you saved, just before you are likely to forget them.",
};

export const dynamic = "force-dynamic";

export default async function WordsRoutePage() {
  const words = await getWordsForCurrentUser();
  return (
    <>
      <SetPageTitle title="My Words" />
      <MyWordsPage initialWords={words} asOf={new Date().toISOString()} />
    </>
  );
}
