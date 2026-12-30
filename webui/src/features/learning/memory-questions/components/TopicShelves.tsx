// src/features/learning/memory-questions/components/TopicShelves.tsx
/**
 * One card per topic above the question list. Tapping a card filters the list to that topic;
 * the card's own link starts a quiz on it. The list is collapsed when there are many topics.
 */
import Link from "next/link";
import { Play } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { summarizeTopics, wellKnownPercent } from "../lib/topics";
import type { MemoryQuestion } from "../types";

/** More topics than this start collapsed, so the list is not pushed far down the phone screen. */
const OPEN_UP_TO = 4;

export function TopicShelves({
  items,
  asOf,
  selected,
  onSelect,
}: {
  items: MemoryQuestion[];
  asOf: number;
  /** The topic the list is filtered to, or null for all topics. */
  selected: string | null;
  onSelect: (topic: string | null) => void;
}) {
  const topics = summarizeTopics(items, asOf);
  if (topics.length === 0) return null;

  return (
    <details className="group rounded-xl border border-border bg-card" open={topics.length <= OPEN_UP_TO ? true : undefined}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        Topics <span className="font-normal text-muted-foreground">({topics.length})</span>
        <span className="ml-auto text-xs font-normal text-muted-foreground group-open:hidden">Show</span>
        <span className="ml-auto hidden text-xs font-normal text-muted-foreground group-open:inline">Hide</span>
      </summary>

      <ul className="grid gap-2 border-t border-border p-3 lg:grid-cols-2">
        {topics.map((topic) => {
          const isSelected = selected === topic.label;
          const percent = wellKnownPercent({ total: topic.total, wellKnown: topic.wellKnown });
          return (
            <li
              key={topic.label}
              className={cn(
                "flex items-stretch overflow-hidden rounded-lg border bg-background",
                isSelected ? "border-primary ring-1 ring-primary" : "border-border",
              )}
            >
              <button
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelect(isSelected ? null : topic.label)}
                className="flex min-h-11 min-w-0 flex-1 flex-col justify-center gap-1 px-3 py-2 text-left transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                <span className="line-clamp-2 break-words text-sm font-medium leading-snug">{topic.label}</span>
                <span className="break-words text-xs text-muted-foreground">
                  {topic.total} {topic.total === 1 ? "question" : "questions"} · {topic.due} due · {topic.wellKnown} of {topic.total} known well
                </span>
                <span className="block h-1 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
                  <span className="block h-full rounded-full bg-primary motion-safe:transition-[width]" style={{ width: `${percent}%` }} />
                </span>
              </button>
              <Link
                href={`/remember/memory-quiz?topic=${encodeURIComponent(topic.label)}`}
                aria-label={`Quiz ${topic.label}`}
                className={cn(
                  buttonVariants({ variant: "ghost", size: "sm" }),
                  "h-auto min-h-11 shrink-0 gap-1.5 rounded-none border-l border-border px-3 md:min-h-9",
                )}
              >
                <Play className="h-4 w-4" aria-hidden />
                Quiz
              </Link>
            </li>
          );
        })}
      </ul>
    </details>
  );
}
