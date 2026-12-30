// src/features/practice/visual-feedback/components/FeedbackResult.tsx
/** One critique: AI label, copy/download/regenerate, and the cards-layout Markdown. */
"use client";

import { Sparkles } from "lucide-react";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { rubricById } from "../lib/rubrics";
import { overallRating } from "../lib/stats";
import { entryToMarkdown } from "../lib/to-markdown";
import type { VisualFeedbackEntry } from "../types";

interface FeedbackResultProps {
  entry: VisualFeedbackEntry;
  /** False when the critique was not saved (no master subject chosen). */
  saved: boolean;
  onRegenerate?: () => void;
  disabled?: boolean;
  /** The earlier attempt at the same skill, to show how the average moved. */
  previous?: VisualFeedbackEntry | null;
}

export function FeedbackResult({ entry, saved, onRegenerate, disabled, previous }: FeedbackResultProps) {
  const overall = overallRating(entry);
  const rubric = rubricById(entry.rubricId);
  const before = previous ? overallRating(previous) : null;
  return (
    <div className="space-y-4">
      <ResultActions
        getText={() => `# ${entry.skill}\n\n${entryToMarkdown(entry)}`}
        filename="visual-feedback"
        onRegenerate={onRegenerate}
        disabled={disabled}
      />
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card p-3">
        {entry.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={entry.thumbnail} alt="Small thumbnail of the photo you kept" className="size-14 shrink-0 rounded-md border border-border object-cover" />
        ) : null}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{entry.skill}</p>
          <p className="text-xs text-muted-foreground">
            {rubric.title} rubric
            {overall !== null ? ` · average ${overall.toFixed(1)}/5` : ""}
            {before !== null ? ` (last time ${before.toFixed(1)})` : ""}
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2 py-1 text-xs text-muted-foreground">
          <Sparkles className="h-3 w-3" aria-hidden />
          AI-generated feedback
        </span>
      </div>
      {!saved && (
        <p role="status" className="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-xs sm:text-sm">
          Not saved: choose a master subject on the Learn page to keep critiques and compare sessions.
        </p>
      )}
      <MarkdownContent content={entryToMarkdown(entry)} layout="cards" />
      {saved && (
        <section aria-labelledby="vf-next-title" className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">
          <h2 id="vf-next-title" className="font-medium">
            Your next step
          </h2>
          <ol className="mt-1.5 list-decimal space-y-1 pl-5">
            <li>Do the drill: {entry.drill}</li>
            <li>
              Take a new photo and name it &ldquo;{entry.skill}&rdquo;. The critique will check whether these fixes show.
            </li>
          </ol>
        </section>
      )}
      <p className="text-xs text-muted-foreground">
        This is an AI opinion from one photo, not an expert verdict. Ratings are for your stated level
        {rubric.id === "physical" ? ". It does not check your movement, timing or power, or confirm your form is safe. Film yourself to check movement, and stop if it hurts." : "."}
      </p>
    </div>
  );
}
