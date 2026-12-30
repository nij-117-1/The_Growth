// src/features/learning/memory-quiz/components/QuizTopicChooser.tsx
/**
 * Topic chips above the quiz: "All topics" plus one chip per topic, each with how many questions
 * are due. Chips are plain links, so the server page re-reads the bank and the counts are fresh
 * after each navigation. Shown only when the bank has questions.
 */
import Link from "next/link";
import type { TopicSummary } from "../lib/topics";

const QUIZ_PATH = "/remember/memory-quiz";

function chipClass(active: boolean): string {
  return [
    "inline-flex min-h-11 max-w-full items-center gap-2 rounded-full border px-3 text-sm md:min-h-9",
    "outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
    active ? "border-primary bg-primary/10 font-medium" : "border-border bg-card hover:bg-muted",
  ].join(" ");
}

export function QuizTopicChooser({ summary, active }: { summary: TopicSummary; active?: string }) {
  if (summary.total === 0) return null;
  const allActive = !active;

  return (
    <nav aria-label="Quiz by topic">
      <ul className="flex flex-wrap gap-2">
        <li>
          <Link href={QUIZ_PATH} aria-current={allActive ? "page" : undefined} className={chipClass(allActive)}>
            <span>All topics</span>
            <span className="text-xs tabular-nums text-muted-foreground">{summary.due} due</span>
          </Link>
        </li>
        {summary.topics.map((topic) => {
          const isActive = topic.name === active;
          return (
            <li key={topic.name} className="max-w-full">
              <Link
                href={`${QUIZ_PATH}?topic=${encodeURIComponent(topic.name)}`}
                aria-current={isActive ? "page" : undefined}
                className={chipClass(isActive)}
              >
                <span className="min-w-0 break-words text-left">{topic.name}</span>
                <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{topic.due} due</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
