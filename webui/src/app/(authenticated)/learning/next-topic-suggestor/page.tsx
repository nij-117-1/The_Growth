import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { NextTopicSuggestor } from "@/features/learning/next-topic-suggestor/components/NextTopicSuggestor";

export const metadata: Metadata = {
  title: "Next Topic Suggestor",
  description: "Recommend the next topics to study, built on what you already know.",
};

export default function NextTopicSuggestorPage() {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <SetPageTitle title="Next Topic Suggestor" />
      <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Next Topic Suggestor</h1>
      <NextTopicSuggestor />
    </div>
  );
}
