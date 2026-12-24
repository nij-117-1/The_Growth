"use client";
// src/features/learning/topic-of-the-day/components/TodayPanel.tsx
/** Today's topic for each broader topic, with its done state. One tap gets a topic that is missing. */
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { generateTopicOfTheDayAction } from "../actions";
import { todayTopicFor, topicsFor } from "../lib/library";
import { TOPIC_OF_THE_DAY_DEFAULTS } from "../options";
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
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [failure, setFailure] = useState<{ broadId: string; message: string } | null>(null);
  if (library.broadTopics.length === 0) return null;

  // Uses the level of the newest topic under this broader topic, so nothing has to be filled in.
  async function getTopic(broadId: string) {
    setBusyId(broadId);
    setFailure(null);
    const level = topicsFor(library, broadId)[0]?.level ?? TOPIC_OF_THE_DAY_DEFAULTS.level;
    const result = await generateTopicOfTheDayAction(broadId, { ...TOPIC_OF_THE_DAY_DEFAULTS, level }).catch(() => null);
    if (!result?.ok) {
      setBusyId(null);
      setFailure({ broadId, message: result?.error ?? "Could not reach the server. Try again." });
      return;
    }
    router.push(`/learning/topic-of-the-day/${broadId}/${result.data.id}`);
  }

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
                    className="line-clamp-2 rounded font-semibold outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring max-md:min-h-11"
                  >
                    {topic.title || "Untitled topic"}
                  </Link>
                  <DoneCheckbox topic={topic} onChanged={onChanged} id={`today-done-${topic.id}`} />
                </>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Button className="h-11 sm:h-11 md:h-8" disabled={busyId !== null} onClick={() => void getTopic(broad.id)}>
                    <CalendarDays className="size-4" />
                    {busyId === broad.id ? "Choosing…" : "Get today's topic"}
                  </Button>
                  <Link href={`/learning/topic-of-the-day/${broad.id}/new`} className={cn(buttonVariants({ variant: "ghost" }), "h-11 sm:h-11 md:h-8")}>
                    Options
                  </Link>
                  <p role="status" className="sr-only">
                    {busyId === broad.id ? `Choosing today's topic for ${broad.name}` : ""}
                  </p>
                  {failure?.broadId === broad.id ? (
                    <p role="alert" className="w-full text-sm text-destructive">
                      {failure.message}
                    </p>
                  ) : null}
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </section>
  );
}
