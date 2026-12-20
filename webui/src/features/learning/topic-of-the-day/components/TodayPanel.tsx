"use client";
// src/features/learning/topic-of-the-day/components/TodayPanel.tsx
/** Today's topic for each broader topic, with its done state. Shown above the broader topic list. */
import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { todayTopicFor } from "../lib/library";
import type { TopicLibrary } from "../types";
import { DoneCheckbox } from "./DoneCheckbox";

export function TodayPanel({
  library,
  today,
  onChanged,
}: {
  library: TopicLibrary;
  today: string;
  onChanged: (library: TopicLibrary) => void;
}) {
  if (library.broadTopics.length === 0) return null;
  const doneToday = library.broadTopics.filter((broad) => todayTopicFor(library, broad.id, today)?.doneAt !== undefined).length;

  return (
    <section aria-labelledby="today-heading" className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="today-heading" className="text-base font-semibold">
          Today
        </h2>
        <p className="text-xs text-muted-foreground">
          {doneToday} of {library.broadTopics.length} done · {today}
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {library.broadTopics.map((broad) => {
          const topic = todayTopicFor(library, broad.id, today);
          return (
            <Card key={broad.id} className="gap-2 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{broad.name}</p>
              {topic ? (
                <>
                  <Link
                    href={`/learning/topic-of-the-day/${broad.id}/${topic.id}`}
                    className="line-clamp-2 rounded font-semibold outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {topic.title || "Untitled topic"}
                  </Link>
                  <DoneCheckbox topic={topic} onChanged={onChanged} id={`today-done-${topic.id}`} />
                </>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm text-muted-foreground">No topic for today yet.</p>
                  <Link href={`/learning/topic-of-the-day/${broad.id}/new`} className={cn(buttonVariants({ variant: "outline" }), "h-11 sm:h-8")}>
                    <CalendarDays className="size-4" />
                    Get topic
                  </Link>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </section>
  );
}
