/**
 * Coach feedback on the latest reply sent to the coach. It sits beside the chat, not inside it. The
 * grade, the tip and a stronger line show first; the analysis is collapsed. The judged reply is
 * quoted above, so the user can tell which reply the feedback is about.
 */
"use client";

import { AlertTriangle, Loader2, PenLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { cn } from "@/lib/utils";
import type { CoachReview, EvaluateResponse, StrategicGrade } from "../../types";

/** MarkdownContent sets reading-size paragraphs; the side panel needs compact ones. */
const BODY = "[&_p]:text-sm [&_p]:leading-6";

const gradeTone: Record<StrategicGrade, string> = {
  A: "text-success",
  B: "text-success",
  C: "text-foreground",
  D: "text-destructive",
  F: "text-destructive",
};

function List({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div className="space-y-1">
      <h3 className="text-sm font-semibold">{title}</h3>
      <ul className="list-disc space-y-1 pl-5">
        {items.map((item, index) => (
          <li key={index}>
            <MarkdownContent content={item} listen={false} className={BODY} />
          </li>
        ))}
      </ul>
    </div>
  );
}

interface FeedbackBodyProps {
  review: CoachReview;
  previousGrade: StrategicGrade | null;
  disabled: boolean;
  onUseRewrite: (line: string) => void;
}

function FeedbackBody({ review, previousGrade, disabled, onUseRewrite }: FeedbackBodyProps) {
  const { evaluation, response } = review;
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <span className={cn("text-4xl font-bold leading-none", gradeTone[evaluation.strategic_grade])}>
          <span className="sr-only">Grade </span>
          {evaluation.strategic_grade}
        </span>
        <div className="min-w-0 text-sm">
          <p className="font-medium">Your status: {evaluation.status_impact}</p>
          {previousGrade && <p className="text-xs text-muted-foreground">Previous review: {previousGrade}</p>}
        </div>
      </div>
      <p className="line-clamp-2 break-words border-l-2 border-border pl-2 text-xs italic text-muted-foreground" title={response}>
        “{response}”
      </p>

      <div className="space-y-1">
        <h3 className="text-sm font-semibold">Next time</h3>
        <MarkdownContent content={evaluation.coaching_tip} listen={false} className={BODY} />
      </div>

      <div className="space-y-2 rounded-lg border border-primary/20 bg-primary/5 p-3">
        <h3 className="text-sm font-semibold">A stronger way to say it</h3>
        <MarkdownContent content={evaluation.the_rewritten_pro_move} listen={false} className={BODY} />
        <Button
          type="button"
          variant="outline"
          className="h-11 max-lg:h-11! gap-2 lg:h-9"
          disabled={disabled}
          onClick={() => onUseRewrite(evaluation.the_rewritten_pro_move)}
        >
          <PenLine className="h-4 w-4" aria-hidden />
          Edit this as my reply
        </Button>
      </div>

      <Disclosure title="Why this grade" className="max-lg:[&>summary]:min-h-11">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold">Reading the subtext</h3>
          <MarkdownContent content={evaluation.subtext_accuracy} listen={false} className={BODY} />
        </div>
        <List title="What worked" items={evaluation.strengths} />
        <List title="What to fix" items={evaluation.critical_flaws} />
      </Disclosure>
    </div>
  );
}

interface CoachFeedbackPanelProps {
  review: CoachReview | null;
  /** One grade per coach review in this meeting. */
  grades: EvaluateResponse[];
  isPending: boolean;
  error: string | null;
  disabled: boolean;
  onUseRewrite: (line: string) => void;
}

export function CoachFeedbackPanel({ review, grades, isPending, error, disabled, onUseRewrite }: CoachFeedbackPanelProps) {
  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <h2 className="text-sm font-semibold">Coach (AI)</h2>
        {isPending && (
          <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden />
            Checking subtext, status and strategy…
          </p>
        )}
        {error && (
          <p role="alert" className="flex items-start gap-1.5 text-sm text-destructive">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            {error}
          </p>
        )}
        {review ? (
          <FeedbackBody
            review={review}
            previousGrade={grades.length > 1 ? grades[grades.length - 2].strategic_grade : null}
            disabled={disabled}
            onUseRewrite={onUseRewrite}
          />
        ) : (
          !isPending && (
            <p className="text-sm text-muted-foreground">
              Write a reply and press “Ask coach” to see how it would land before you say it. The other person never
              sees the coaching.
            </p>
          )
        )}
        {/* Announced once per new review. */}
        <p role="status" className="sr-only">
          {review && !isPending ? `Coach feedback ready. Grade ${review.evaluation.strategic_grade}.` : ""}
        </p>
      </CardContent>
    </Card>
  );
}
