"use client";

/**
 * One "Next Topics" page. Suggestions is the saved list with its generator. Subtopics breaks a
 * topic you finished into what to study next, based on your roadmaps.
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
    <ToolTabsHub
      basePath="/learning/topic-suggestions"
      tabs={[
        {
          value: "suggestions",
          label: "Topic Suggestions",
          content: (
            <div className="mx-auto w-full max-w-3xl space-y-4">
              <p className="text-sm text-muted-foreground">
                Next-topic recommendations that build on what you know, without repeating past ideas.
              </p>
              <TopicSuggestionsList initialTopics={topics} />
            </div>
          ),
        },
        {
          value: "subtopics",
          label: "Subtopics",
          content: (
            <div className="mx-auto w-full max-w-3xl space-y-4">
              <SubtopicLister learned={learned} />
            </div>
          ),
        },
      ]}
    />
  );
}
