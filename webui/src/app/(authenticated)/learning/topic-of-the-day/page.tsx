import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { loadTopicLibraryForCurrentUser } from "@/features/learning/topic-of-the-day/lib/store";
import { TopicOfTheDayList } from "@/features/learning/topic-of-the-day/components/TopicOfTheDayList";
import { dailyDate } from "@/features/learning/topic-of-the-day/lib/daily";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Topic of the Day",
  description: "Keep a list of broader topics and get a focused daily topic inside each one, with a small task for today.",
};

export default async function TopicOfTheDayPage() {
  const library = await loadTopicLibraryForCurrentUser();
  const today = dailyDate(new Date());

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <SetPageTitle title="Topic of the Day" />
      <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Topic of the Day</h1>
      <TopicOfTheDayList initialLibrary={library} today={today} />
    </div>
  );
}
