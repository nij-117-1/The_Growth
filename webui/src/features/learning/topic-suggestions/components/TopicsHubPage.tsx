"use client";

// Adopted design (design-lab, 2026-12-30). Differs on purpose: one page header with a compact tab switch
// (no sticky tab bar, which covered the description on desktop); the list opens with an "Up next" card that
// gives the one next step; example subjects fill the first field; the breakdown tab has no second heading.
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
    <ToolTabsHub
      basePath="/learn/topic-suggestions"
      title="Next Topics"
      titleLevel="h2"
      tabs={[
        {
          value: "suggestions",
          label: "What next?",
          description: "Keep a short list of topics to study. Study the next one, break it down, or tick it off.",
          content: (
            <div className="mx-auto w-full max-w-3xl space-y-4">
              <TopicSuggestionsList initialTopics={topics} />
            </div>
          ),
        },
        {
          value: "subtopics",
          label: "Break down a topic",
          description: "Turn one topic, or what you have finished in your roadmaps, into ordered pieces to study.",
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
