// src/features/practice/executive-eq/components/results/CoachFeedbackPanel.tsx
/**
 * Coach feedback on the latest reply sent to the coach. It sits beside the chat, not inside it. The
 * grade and the tip show first; the full breakdown is collapsed. The reply that was judged is quoted
 * above, so the user can tell which reply the feedback is about.
 */
"use client";

import { AlertTriangle, Check, Loader2, Scissors, Sparkles, Target, type LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { cn } from "@/lib/utils";
import type { CoachReview, EvaluateResponse } from "../../types";

const gradeTone: Record<string, string> = {
  A: "text-success",
  B: "text-amber-600 dark:text-amber-400",
  C: "text-orange-600 dark:text-orange-400",
  D: "text-rose-600 dark:text-rose-400",
  F: "text-rose-700 dark:text-rose-500",
};

function ListBlock({ icon: Icon, title, items, tone }: { icon: LucideIcon; title: string; items: string[]; tone: string }) {
  if (items.length === 0) return null;
  return (
    <div className="space-y-1">
      <p className="flex items-center gap-1.5 text-sm font-semibold">
        <Icon className={cn("h-4 w-4", tone)} /> {title}
      </p>
      <ul className="list-disc space-y-1 pl-5 text-sm">
        {items.map((item) => (
          <li key={item}><MarkdownContent content={item} listen={false} className="text-sm" /></li>
        ))}
      </ul>
    </div>
  );
}

function FeedbackBody({ review }: { review: CoachReview }) {
  const { evaluation, response } = review;
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <p className="text-xs font-medium text-muted-foreground">About this reply</p>
        <p className="whitespace-pre-wrap break-words rounded-lg bg-muted/40 p-3 text-sm italic">{response}</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <span className="rounded-full border border-border px-2.5 py-0.5 text-xs font-medium">
          Status: {evaluation.status_impact}
        </span>
        <span className="flex items-baseline gap-1.5 text-sm">
          Strategic grade
          <span className={cn("text-2xl font-bold", gradeTone[evaluation.strategic_grade])}>
            {evaluation.strategic_grade}
          </span>
        </span>
      </div>

      <div className="space-y-1.5 rounded-lg border border-primary/20 bg-primary/5 p-3">
        <p className="text-sm font-semibold">Tip for the next turn</p>
        <MarkdownContent content={evaluation.coaching_tip} listen={false} className="text-sm" />
      </div>

      <details className="group rounded-lg border border-border">
        <summary className="flex min-h-11 cursor-pointer select-none items-center rounded-lg px-3 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          Full breakdown
        </summary>
        <div className="space-y-4 border-t border-border p-3">
          <div className="space-y-1">
            <p className="flex items-center gap-1.5 text-sm font-semibold">
              <Target className="h-4 w-4 text-primary" /> Subtext
            </p>
            <MarkdownContent content={evaluation.subtext_accuracy} listen={false} className="text-sm" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <ListBlock icon={Check} title="What worked" items={evaluation.strengths} tone="text-success" />
            <ListBlock icon={Scissors} title="What to fix" items={evaluation.critical_flaws} tone="text-destructive" />
          </div>

          <div className="space-y-1.5 rounded-lg border border-primary/20 bg-primary/5 p-3">
            <p className="text-sm font-semibold">A master negotiator&apos;s version</p>
            <MarkdownContent content={evaluation.the_rewritten_pro_move} listen={false} className="text-sm" />
          </div>
        </div>
      </details>

      <p className="text-xs text-muted-foreground">
        Revise your reply in the box and submit it to the coach again, or send it to the NPC.
      </p>
    </div>
  );
}

interface CoachFeedbackPanelProps {
  review: CoachReview | null;
  /** One grade per coach review, shown as chips. */
  grades: EvaluateResponse[];
  isPending: boolean;
  error: string | null;
}

export function CoachFeedbackPanel({ review, grades, isPending, error }: CoachFeedbackPanelProps) {
  return (
    <Card>
      <CardContent className="space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-sm font-semibold">
            <Sparkles className="h-4 w-4 text-primary" />
            Coach feedback
          </h2>
          {grades.length > 0 && (
            <div role="group" aria-label={`Coach grades: ${grades.map((g) => g.strategic_grade).join(", ")}`} className="flex items-center gap-1.5">
              {grades.map((grade, index) => (
                <span
                  key={index}
                  aria-hidden="true"
                  title={`Review ${index + 1}: grade ${grade.strategic_grade}`}
                  className={cn(
                    "flex h-6 w-6 items-center justify-center rounded-full border border-border text-xs font-bold tabular-nums",
                    gradeTone[grade.strategic_grade],
                  )}
                >
                  {grade.strategic_grade}
                </span>
              ))}
            </div>
          )}
        </div>

        {isPending && (
          <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Checking subtext, status and strategy…
          </p>
        )}
        {error && (
          <p role="alert" className="flex items-center gap-1.5 text-sm text-destructive">
            <AlertTriangle className="h-4 w-4" />
            {error}
          </p>
        )}

        {review ? (
          <FeedbackBody review={review} />
        ) : (
          !isPending && (
            <p className="text-sm text-muted-foreground">
              Submit a reply to the coach to see feedback here. Feedback stays out of the chat, and the NPC does not
              respond to it.
            </p>
          )
        )}

        {/* Announced once per new review. The feedback card itself is not a live region. */}
        <p role="status" className="sr-only">
          {review && !isPending ? `Coach feedback ready. Strategic grade ${review.evaluation.strategic_grade}.` : ""}
        </p>
      </CardContent>
    </Card>
  );
}
