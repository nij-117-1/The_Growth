import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { loadTopicsForCurrentUser } from "@/features/learning/topic-suggestions/lib/store";
import { TopicSuggestionsList } from "@/features/learning/topic-suggestions/components/TopicSuggestionsList";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Topic Suggestions",
  description: "Next-topic recommendations that build on what you know, without repeating past ideas.",
};

export default async function TopicSuggestionsPage() {
  const topics = await loadTopicsForCurrentUser();

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <SetPageTitle title="Topic Suggestions" />
      <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Topic Suggestions</h1>
      <TopicSuggestionsList initialTopics={topics} />
    </div>
  );
}
