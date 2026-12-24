// src/features/practice/interview/components/session/ReviewStage.tsx
/**
 * The review of one answer: the score, what to fix, what worked, and a stronger answer. The score
 * breakdown and what the interviewer looked for are folded. The candidate can answer again.
 */
"use client";

import { useState } from "react";
import { Loader2, Pencil, RotateCcw, StepForward } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { ListenButton, VoiceTextarea } from "@/features/voice";
import { StageShell } from "./StageShell";
import type { AnswerReviewResponse, QuestionGenerateResponse } from "../../types";

const SCORE_ROWS = [
  { key: "technical_accuracy", label: "Technical accuracy" },
  { key: "completeness", label: "Completeness" },
  { key: "clarity_score", label: "Clarity" },
  { key: "depth_score", label: "Depth" },
] as const;

function BulletList({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h3 className="mb-1 text-sm font-semibold">{title}</h3>
      <ul className="list-outside list-disc space-y-1 pl-5 text-sm">
        {items.map((item, index) => (
          <li key={`${index}-${item}`}>
            <MarkdownContent content={item} listen={false} size="compact" />
          </li>
        ))}
      </ul>
    </div>
  );
}

interface ReviewStageProps {
  question: QuestionGenerateResponse | null;
  review: AnswerReviewResponse;
  submittedAnswer: string;
  isPending: boolean;
  error: string | null;
  /** True when this was the last question, so the next step is the report. */
  isLast: boolean;
  onNext: () => void;
  onReReview: (answer: string) => void;
}

export function ReviewStage({
  question,
  review,
  submittedAnswer,
  isPending,
  error,
  isLast,
  onNext,
  onReReview,
}: ReviewStageProps) {
  // null while not editing.
  const [draft, setDraft] = useState<string | null>(null);
  const [previous, setPrevious] = useState<number | null>(null);
  const editing = draft !== null;

  return (
    <StageShell
      step="AI feedback"
      label={question?.topic || "Your answer"}
      error={error}
      actions={
        editing ? (
          <>
            <Button type="button" variant="ghost" className="h-11 sm:h-11 lg:h-9" onClick={() => setDraft(null)} disabled={isPending}>
              Cancel
            </Button>
            <Button
              type="button"
              className="h-11 sm:h-11 gap-1.5 lg:h-9"
              disabled={isPending || !draft.trim()}
              onClick={() => {
                setPrevious(review.overall_score);
                onReReview(draft.trim());
                setDraft(null);
              }}
            >
              <RotateCcw className="h-4 w-4" aria-hidden />
              Score again
            </Button>
          </>
        ) : (
          <>
            <Button
              type="button"
              variant="outline"
              className="h-11 sm:h-11 gap-1.5 lg:h-9"
              disabled={isPending}
              onClick={() => setDraft(submittedAnswer)}
            >
              <Pencil className="h-4 w-4" aria-hidden />
              Answer again
            </Button>
            <Button type="button" className="h-11 sm:h-11 gap-1.5 lg:h-9" onClick={onNext} disabled={isPending}>
              {isPending ? (
                <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden />
              ) : (
                <StepForward className="h-4 w-4" aria-hidden />
              )}
              {isLast ? "See my report" : "Next question"}
            </Button>
          </>
        )
      }
    >
      <p role="status" className="flex flex-wrap items-baseline gap-2">
        <span className="text-3xl font-bold tabular-nums">{review.overall_score.toFixed(1)}</span>
        <span className="text-sm text-muted-foreground">out of 10</span>
        {previous !== null && !isPending ? (
          <span className="text-sm text-muted-foreground">(last try {previous.toFixed(1)})</span>
        ) : null}
      </p>
      {question ? (
        <Disclosure title="The question" className="max-lg:[&>summary]:min-h-11">
          <MarkdownContent content={question.question} listen={false} size="compact" />
        </Disclosure>
      ) : null}

      <BulletList title="Fix this" items={review.weaknesses} />
      <BulletList title="Keep doing this" items={review.strengths} />

      {review.improved_answer ? (
        <div className="rounded-lg border border-success/30 bg-success/10 p-3">
          <h3 className="mb-1 text-sm font-semibold">A stronger answer</h3>
          <MarkdownContent content={review.improved_answer} listen={false} size="compact" />
          <ListenButton text={review.improved_answer} label="stronger answer" />
        </div>
      ) : null}

      <Disclosure title="Score breakdown and what they looked for" className="max-lg:[&>summary]:min-h-11">
        {SCORE_ROWS.map(({ key, label }) => (
          <div key={key} className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">{label}</span>
              <span className="font-semibold tabular-nums">{review[key].toFixed(1)}/10</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
              <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, review[key] * 10)}%` }} />
            </div>
          </div>
        ))}
        {review.missed_keywords.length > 0 ? <p>Not mentioned: {review.missed_keywords.join(", ")}</p> : null}
        {question?.evaluation_criteria ? (
          <MarkdownContent content={question.evaluation_criteria} listen={false} size="compact" />
        ) : null}
      </Disclosure>

      {editing ? (
        <div className="space-y-1.5 border-t pt-3">
          <Label htmlFor="review_answer_edit">Your new answer</Label>
          <VoiceTextarea
            id="review_answer_edit"
            autoFocus
            className="min-h-32 resize-y bg-transparent max-lg:scroll-mb-24"
            maxLength={10000}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
        </div>
      ) : null}
    </StageShell>
  );
}
