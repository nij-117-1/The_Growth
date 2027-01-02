import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { loadTopicLibraryForCurrentUser } from "@/features/learning/topic-of-the-day/lib/store";
import { TopicOfTheDayList } from "@/features/learning/topic-of-the-day/components/TopicOfTheDayList";
import { dailyDate } from "@/features/learning/topic-of-the-day/lib/daily";
import { WhatToLearnNextFrame } from "@/features/learn/what-to-learn-next/components/WhatToLearnNextFrame";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const DESCRIPTION =
  "Keep a list of broader topics and get a focused daily topic inside each one, with a small task for today.";

export const metadata: Metadata = {
  title: "Topic of the Day | What to learn next",
  description: DESCRIPTION,
};

export default async function TopicOfTheDayPage({
  searchParams,
}: {
  searchParams: Promise<{ add?: string | string[] }>;
}) {
  const { add } = await searchParams;
  const library = await loadTopicLibraryForCurrentUser();
  const today = dailyDate(new Date());

  return (
    <>
      <SetPageTitle title="What to learn next" />
      <WhatToLearnNextFrame mode="day" description={DESCRIPTION}>
        <TopicOfTheDayList initialLibrary={library} today={today} initialName={typeof add === "string" ? add : ""} />
      </WhatToLearnNextFrame>
    </>
  );
}
