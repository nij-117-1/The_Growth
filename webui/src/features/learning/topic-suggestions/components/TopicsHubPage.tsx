"use client";

/**
 * One "Next Topics" page with two questions. "What next?" keeps a shortlist of topics to study.
 * "Break down a topic" turns one topic (or your finished roadmap items) into the next pieces.
 */
import { ToolTabsHub } from "@/features/learning/components/ToolTabsHub";
import { SubtopicLister } from "@/features/learning/subtopic-lister/components/SubtopicLister";
import type { LearnedTopic } from "@/features/learning/subtopic-lister/types";
import type { SavedTopic } from "../types";
import { TopicSuggestionsList } from "./TopicSuggestionsList";

interface TopicsHubPageProps {
  topics: SavedTopic[];
  learned: LearnedTopic[];
}

export function TopicsHubPage({ topics, learned }: TopicsHubPageProps) {
  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Next Topics</h1>
        <p className="text-sm text-muted-foreground">
          Choose what to study next. Keep a short list, then break a topic down or study it daily.
        </p>
      </header>
      <ToolTabsHub
        basePath="/learn/topic-suggestions"
        tabs={[
          {
            value: "suggestions",
            label: "What next?",
            content: (
              <div className="mx-auto w-full max-w-3xl space-y-4">
                <TopicSuggestionsList initialTopics={topics} />
              </div>
            ),
          },
          {
            value: "subtopics",
            label: "Break down a topic",
            content: (
              <div className="mx-auto w-full max-w-3xl space-y-4">
                <SubtopicLister learned={learned} />
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
