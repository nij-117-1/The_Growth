"use client";
// src/features/learning/topic-of-the-day/components/TodayPanel.tsx
/**
 * Today as a checklist. Only topics not yet done are listed; completed ones sit behind a toggle.
 * One tap gets a topic that is missing.
 */
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays, ChevronDown } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { generateTopicOfTheDayAction } from "../actions";
import { todayTopicFor, topicsFor } from "../lib/library";
import { TOPIC_OF_THE_DAY_DEFAULTS } from "../options";
import type { BroadTopic, SavedTopic, TopicLibrary } from "../types";
import { DoneCheckbox } from "./DoneCheckbox";
import { StudyLabel } from "./StudyLabel";

interface TodayRow {
  broad: BroadTopic;
  topic: SavedTopic | undefined;
}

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
  const [showCompleted, setShowCompleted] = useState(false);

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

  const total = library.broadTopics.length;

  if (total === 0) {
    return (
      <section aria-labelledby="today-heading" className="space-y-3">
        <h2 id="today-heading" className="text-base font-semibold">
          Today
        </h2>
        <Card className="gap-2 p-5">
          <p className="font-semibold">Start with one broader area</p>
          <p className="text-sm text-muted-foreground">
            Add an area you study, such as Biology, Machine learning, or Personal finance. Each day you get one topic name to research.
          </p>
        </Card>
      </section>
    );
  }

  const rows: TodayRow[] = library.broadTopics.map((broad) => ({ broad, topic: todayTopicFor(library, broad.id, today) }));
  const pending = rows.filter((row) => row.topic?.doneAt === undefined);
  const completed = rows.filter((row) => row.topic?.doneAt !== undefined);
  const percent = Math.round((completed.length / total) * 100);

  function renderRow({ broad, topic }: TodayRow) {
    return (
      <li key={broad.id}>
        <Card className="flex-row flex-wrap items-center gap-x-4 gap-y-2 p-4">
          <div className="min-w-0 flex-1 basis-56 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{broad.name}</p>
              {topic ? <StudyLabel done={topic.doneAt !== undefined} /> : null}
            </div>
            {topic ? (
              <Link
                href={`/learning/topic-of-the-day/${broad.id}/${topic.id}`}
                className="line-clamp-2 rounded font-semibold outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring max-md:min-h-11"
              >
                {topic.title || "Untitled topic"}
              </Link>
            ) : (
              <p className="text-sm text-muted-foreground">No topic picked for today.</p>
            )}
          </div>

          {topic ? (
            <DoneCheckbox topic={topic} onChanged={onChanged} id={`today-done-${topic.id}`} />
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <Button className="h-11 sm:h-11 md:h-8" disabled={busyId !== null} onClick={() => void getTopic(broad.id)}>
                <CalendarDays className="size-4" />
                {busyId === broad.id ? "Choosing…" : "Get today's topic"}
              </Button>
              <Link href={`/learning/topic-of-the-day/${broad.id}/new`} className={cn(buttonVariants({ variant: "ghost" }), "h-11 sm:h-11 md:h-8")}>
                Options
              </Link>
            </div>
          )}

          <p role="status" className="sr-only">
            {busyId === broad.id ? `Choosing today's topic for ${broad.name}` : ""}
          </p>
          {failure?.broadId === broad.id ? (
            <p role="alert" className="w-full text-sm text-destructive">
              {failure.message}
            </p>
          ) : null}
        </Card>
      </li>
    );
  }

  return (
    <section aria-labelledby="today-heading" className="space-y-4">
      <div className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="today-heading" className="text-base font-semibold">
            Today
          </h2>
          <p className="text-xs text-muted-foreground">{today}</p>
        </div>
        <div className="flex items-center gap-3">
          <div
            role="progressbar"
            aria-label="Topics done today"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={completed.length}
            className="h-2 flex-1 overflow-hidden rounded-full bg-muted"
          >
            <div className="h-full rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${percent}%` }} />
          </div>
          <p className="shrink-0 text-xs text-muted-foreground">
            {completed.length} of {total} done
          </p>
        </div>
      </div>

      {pending.length > 0 ? (
        <ul className="flex flex-col gap-2">{pending.map(renderRow)}</ul>
      ) : (
        <Card className="gap-1 p-4">
          <p className="font-semibold">All of today&apos;s topics are done.</p>
          <p className="text-sm text-muted-foreground">Come back tomorrow for new ones.</p>
        </Card>
      )}

      {completed.length > 0 ? (
        <div className="space-y-2">
          <Button
            variant="ghost"
            className="h-11 md:h-8"
            aria-expanded={showCompleted}
            aria-controls="today-completed"
            onClick={() => setShowCompleted((open) => !open)}
          >
            <ChevronDown className={cn("size-4 transition-transform motion-reduce:transition-none", showCompleted && "rotate-180")} />
            {showCompleted ? "Hide completed" : `View completed (${completed.length})`}
          </Button>
          {showCompleted ? <ul id="today-completed" className="flex flex-col gap-2">{completed.map(renderRow)}</ul> : null}
        </div>
      ) : null}
    </section>
  );
}
