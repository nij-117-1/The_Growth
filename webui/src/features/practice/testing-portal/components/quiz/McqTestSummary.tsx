// src/features/practice/testing-portal/components/quiz/McqTestSummary.tsx
/**
 * The summary shown once a test is sent in (or time runs out). Every question is listed with the
 * answer given, the right answer and the reason, including questions that were left unanswered.
 */
"use client";

import { CheckCircle2, MinusCircle, Trophy, XCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { cn } from "@/lib/utils";
import type { McqItem } from "../../types";
import type { OptionKey, SetOutcome } from "../../lib/mcq-rules";
import { summarizeTest, type SummaryStatus } from "../../lib/test-summary";
import { InlineCode } from "./InlineCode";

const STATUS: Record<SummaryStatus, { label: string; className: string; icon: typeof CheckCircle2 }> = {
  right: { label: "Right", className: "text-success", icon: CheckCircle2 },
  wrong: { label: "Wrong", className: "text-destructive", icon: XCircle },
  none: { label: "No answer", className: "text-muted-foreground", icon: MinusCircle },
};

interface McqTestSummaryProps {
  questions: McqItem[];
  selectedFor: (question: McqItem) => string | undefined;
  outcome: SetOutcome;
}

/** Shows an option as "B. text", or a plain note when there is no option. */
function OptionText({ letter, options }: { letter: string | undefined; options: McqItem["options"] }) {
  if (!letter) return <span className="text-muted-foreground">No answer</span>;
  const text = options[letter as OptionKey];
  return (
    <span className="flex min-w-0 items-start gap-1.5">
      <span className="font-semibold">{letter}.</span>
      <span className="min-w-0 break-words">
        <InlineCode text={text ?? ""} />
      </span>
    </span>
  );
}

export function McqTestSummary({ questions, selectedFor, outcome }: McqTestSummaryProps) {
  const summary = summarizeTest(questions, selectedFor);

  return (
    <section aria-labelledby="mcq-test-summary" className="space-y-4">
      <Card>
        <CardContent className="space-y-2 p-4">
          <h3 id="mcq-test-summary" className="flex items-center gap-2 text-base font-semibold">
            <Trophy className="h-5 w-5 text-primary" aria-hidden />
            Test summary: {outcome.right} of {outcome.total} right
          </h3>
          {outcome.timedOut && <p className="text-sm text-muted-foreground">Time ran out. Questions with no answer count as wrong.</p>}
          <p className="text-sm text-muted-foreground">
            A test has one try. For each question below: your answer, the right answer and the reason.
          </p>
        </CardContent>
      </Card>

      <ol className="space-y-3">
        {summary.rows.map((row) => {
          const status = STATUS[row.status];
          const StatusIcon = status.icon;
          return (
            <li key={row.index}>
              <Card>
                <CardContent className="space-y-3 p-4 sm:p-5">
                  <div className="flex items-start gap-2">
                    <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                      {row.index + 1}
                    </span>
                    <div className="min-w-0 flex-1 space-y-2">
                      <MarkdownContent content={row.questionText} className="!prose-sm" />
                      <p className={cn("flex items-center gap-1.5 text-sm font-medium", status.className)}>
                        <StatusIcon className="h-4 w-4" aria-hidden />
                        {status.label}
                      </p>
                    </div>
                  </div>

                  <dl className="grid gap-2 text-sm sm:grid-cols-2">
                    <div className="rounded-lg border border-border p-3">
                      <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Your answer</dt>
                      <dd className="mt-1">
                        <OptionText letter={row.chosen} options={row.options} />
                      </dd>
                    </div>
                    <div className="rounded-lg border border-success/40 bg-success/5 p-3">
                      <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Right answer</dt>
                      <dd className="mt-1">
                        {row.correct ? <OptionText letter={row.correct} options={row.options} /> : <span className="text-muted-foreground">Not available</span>}
                      </dd>
                    </div>
                  </dl>

                  {row.explanation && (
                    <div className="space-y-1 rounded-lg border border-border bg-muted/30 p-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Why</p>
                      <MarkdownContent content={row.explanation} listen={false} className="text-sm leading-relaxed" />
                    </div>
                  )}
                </CardContent>
              </Card>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
