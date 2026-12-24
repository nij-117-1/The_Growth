// src/features/practice/interview/components/session/ReviewStage.tsx
/**
 * Stage ④ — Answer reviewer output: five score bars, strengths/weaknesses,
 * missed keywords and the ideal answer. Gate: Proceed (track progress) or
 * Re-review (edit the answer and score it again).
 */
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { VoiceTextarea, ListenButton } from "@/features/voice";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Pencil, RotateCcw, StepForward } from "lucide-react";
import { StageShell, StageBadge } from "./StageShell";
import { useSyncedDraft } from "../../hooks/useSyncedDraft";
import { recommendationLabels } from "../../lib/options";
import type { AnswerReviewResponse } from "../../types";

const SCORE_ROWS: Array<{ key: keyof AnswerReviewResponse; label: string }> = [
  { key: "overall_score", label: "Overall" },
  { key: "technical_accuracy", label: "Technical accuracy" },
  { key: "completeness", label: "Completeness" },
  { key: "clarity_score", label: "Clarity" },
  { key: "depth_score", label: "Depth" },
];

function BulletList({ title, items, tone }: { title: string; items: string[]; tone: "good" | "bad" }) {
  if (items.length === 0) return null;
  return (
    <div>
      <p className="mb-1 text-sm font-medium">{title}</p>
      <ul className="list-inside list-disc space-y-0.5 text-sm text-muted-foreground">
        {items.map((item) => (
          <li key={item} className={tone === "bad" ? "text-amber-600 dark:text-amber-500" : undefined}>
            <MarkdownContent content={item} listen={false} className="text-sm" />
          </li>
        ))}
      </ul>
    </div>
  );
}

interface ReviewStageProps {
  review: AnswerReviewResponse;
  submittedAnswer: string;
  isPending: boolean;
  error: string | null;
  onProceed: () => void;
  onReReview: (answer: string) => void;
}

export function ReviewStage({
  review,
  submittedAnswer,
  isPending,
  error,
  onProceed,
  onReReview,
}: ReviewStageProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useSyncedDraft(submittedAnswer);

  return (
    <StageShell
      step="Step 3"
      label="Reviewer feedback"
      hint={`AI-generated scores. Suggested next step: ${recommendationLabels[review.recommendation] ?? review.recommendation}`}
      error={error}
      actions={
        editing ? (
          <>
            <Button type="button" variant="ghost" onClick={() => setEditing(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                onReReview(draft.trim() || submittedAnswer);
                setEditing(false);
              }}
              disabled={isPending || !draft.trim()}
              className="gap-1.5"
            >
              <RotateCcw className="h-4 w-4" />
              Re-review
            </Button>
          </>
        ) : (
          <>
            <Button type="button" variant="outline" onClick={() => setEditing(true)} disabled={isPending} className="gap-1.5 max-sm:size-11 max-sm:px-0" aria-label="Edit answer" title="Edit answer">
              <Pencil className="h-4 w-4" />
              <span className="max-sm:sr-only">Edit answer</span>
            </Button>
            <Button type="button" onClick={onProceed} disabled={isPending} className="gap-1.5">
              <StepForward className="h-4 w-4" />
              Track progress
            </Button>
          </>
        )
      }
    >
      <div className="space-y-2">
        {SCORE_ROWS.map(({ key, label }) => {
          const value = review[key];
          const numeric = typeof value === "number" ? value : 0;
          const isOverall = key === "overall_score";
          return (
            <div key={key} className={isOverall ? "flex items-center gap-3" : "space-y-1"}>
              <div className="flex w-full items-center justify-between text-sm">
                <span className={isOverall ? "font-semibold" : "text-muted-foreground"}>{label}</span>
                <span className={isOverall ? "text-xl font-bold tabular-nums" : "font-semibold tabular-nums"}>
                  {numeric.toFixed(1)}
                  <span className="text-xs font-normal text-muted-foreground">/10</span>
                </span>
              </div>
              {!isOverall ? (
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${Math.min(100, (numeric / 10) * 100)}%` }}
                  />
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <BulletList title="Strengths" items={review.strengths} tone="good" />
        <BulletList title="Weaknesses" items={review.weaknesses} tone="bad" />
        <BulletList title="Missed keywords" items={review.missed_keywords} tone="bad" />
      </div>

      {review.follow_up_suggestion ? (
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <StageBadge className="border-primary/30 bg-primary/10 text-primary">follow-up</StageBadge>
          <MarkdownContent content={review.follow_up_suggestion} listen={false} className="min-w-0 flex-1 text-sm" />
        </div>
      ) : null}

      {review.improved_answer ? (
        <div className="rounded-lg border border-success/30 bg-success/10 p-3 text-sm leading-relaxed">
          <p className="mb-1 font-medium text-success">How an ideal answer looks</p>
          <MarkdownContent content={review.improved_answer} listen={false} className="text-foreground/85" />
          <ListenButton text={review.improved_answer} label="ideal answer" />
        </div>
      ) : null}

      {editing ? (
        <div className="space-y-1.5 border-t pt-3">
          <Label htmlFor="review_answer_edit">Your answer</Label>
          <VoiceTextarea
            id="review_answer_edit"
            className="min-h-32 resize-y bg-transparent"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
        </div>
      ) : null}
    </StageShell>
  );
}
