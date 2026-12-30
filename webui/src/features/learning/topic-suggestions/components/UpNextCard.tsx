"use client";
// src/features/learning/topic-suggestions/components/UpNextCard.tsx
/** "Up next": the one topic to study now, with the next step (study it, break it down, or tick it done). */
import { Check, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SavedTopic } from "../types";
import { TopicHandoffs } from "./TopicHandoffs";

interface UpNextCardProps {
  topic: SavedTopic;
  /** Topics not done yet, including this one. */
  remaining: number;
  busy: boolean;
  onDone: () => void;
}

export function UpNextCard({ topic, remaining, busy, onDone }: UpNextCardProps) {
  return (
    <section aria-labelledby="ts-up-next" className="space-y-3 rounded-lg border border-primary/30 bg-primary/5 p-4">
      <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <Target className="size-3.5 text-primary" aria-hidden />
        <span id="ts-up-next">Up next</span>
        <span aria-hidden>·</span>
        <span>
          {remaining} {remaining === 1 ? "topic" : "topics"} to go
        </span>
      </div>
      <div className="min-w-0 space-y-1">
        <p className="break-words text-lg font-semibold">{topic.topicName}</p>
        {topic.reason.trim() !== "" ? (
          <p className="line-clamp-3 text-sm text-muted-foreground">{topic.reason}</p>
        ) : null}
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <Button className="h-11 sm:h-11 md:h-9" disabled={busy} onClick={onDone} aria-label={`Mark ${topic.topicName} done`}>
          <Check className="size-4" />
          {busy ? "Saving..." : "Mark done"}
        </Button>
        <TopicHandoffs topic={topic.topicName} targets={["daily", "breakDown"]} />
      </div>
    </section>
  );
}
