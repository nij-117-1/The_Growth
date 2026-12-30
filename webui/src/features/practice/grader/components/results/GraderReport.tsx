// src/features/practice/grader/components/results/GraderReport.tsx
/**
 * Result for the Performance Grader route. The score comes with a word for its band (colour is never the
 * only signal), the trail of tries on this question, the one fix first, then the detail. The stronger
 * answer is folded and labelled as AI-written. Theme tokens only.
 */
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { cn } from "@/lib/utils";
import { AlertTriangle, Check, CheckCircle2, Gauge, Target, Wand2, XCircle } from "lucide-react";
import { summarizeTrail } from "../../lib/attempts";
import type { GradingResponse } from "../../types";

/** Bands match the grading rules in prompts.ts: 7 and up solid, 4 to 6.9 partly right, under 4 needs work. */
function scoreBand(score: number): { label: string; bar: string; text: string } {
  if (score >= 7) return { label: "Solid", bar: "bg-success", text: "text-success" };
  if (score >= 4) return { label: "Partly right", bar: "bg-primary", text: "text-foreground" };
  return { label: "Needs work", bar: "bg-destructive", text: "text-destructive" };
}

interface GraderReportProps {
  result: GradingResponse;
  /** Scores of the tries on this question, oldest first. The last one is this grade. */
  trail: number[];
  onRegenerate?: () => void;
  regenerateDisabled?: boolean;
}

export function GraderReport({ result, trail, onRegenerate, regenerateDisabled }: GraderReportProps) {
  const band = scoreBand(result.score);
  const summary = summarizeTrail(trail);

  return (
    <Card>
      <CardContent className="space-y-4 p-4 sm:space-y-5 sm:p-5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex items-baseline gap-1">
            <span className={cn("text-3xl font-bold tabular-nums", band.text)}>{result.score.toFixed(1)}</span>
            <span className="text-sm text-muted-foreground">/ 10</span>
          </div>
          <div className="min-w-0 flex-1 basis-32">
            <p className="mb-1 text-sm font-medium">{band.label}</p>
            <div className="h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden>
              <div
                className={cn("h-full rounded-full motion-safe:transition-all", band.bar)}
                style={{ width: `${Math.max(4, result.score * 10)}%` }}
              />
            </div>
          </div>
          {result.is_target_met ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-3 py-1 text-sm font-medium text-success">
              <CheckCircle2 className="h-4 w-4" aria-hidden />
              Objective met
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-destructive/30 bg-destructive/10 px-3 py-1 text-sm font-medium text-destructive">
              <XCircle className="h-4 w-4" aria-hidden />
              Objective not met
            </span>
          )}
        </div>

        {summary && trail.length > 1 && (
          <section aria-labelledby="grader-trail" className="rounded-lg border border-border p-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <h3 id="grader-trail" className="text-sm font-semibold">
                Your tries on this question
              </h3>
              <p className="text-sm text-muted-foreground">
                Best <span className="font-medium tabular-nums text-foreground">{summary.best.toFixed(1)}</span>
                {summary.change !== undefined && summary.change !== 0 && (
                  <>
                    {" · "}
                    {summary.change > 0 ? "up" : "down"}{" "}
                    <span className="font-medium tabular-nums text-foreground">{Math.abs(summary.change).toFixed(1)}</span>{" "}
                    on the last try
                  </>
                )}
              </p>
            </div>
            <ol className="mt-3 flex h-20 items-end gap-2" aria-label="Scores, oldest first">
              {trail.map((score, index) => (
                <li key={index} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1">
                  <span className="text-xs tabular-nums text-muted-foreground">{score.toFixed(1)}</span>
                  <span
                    className={cn(
                      "w-full max-w-10 rounded-t-md",
                      index === trail.length - 1 ? "bg-primary" : "bg-muted-foreground/40",
                    )}
                    style={{ height: `${Math.max(6, score * 5)}px` }}
                  />
                </li>
              ))}
            </ol>
            <p className="mt-2 text-xs text-muted-foreground">Latest try is the darkest bar. Regenerating the same answer updates its bar.</p>
          </section>
        )}

        {result.top_fix?.trim() && (
          <div className="flex items-start gap-2 rounded-lg border border-primary/30 bg-primary/5 p-3">
            <Target className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-semibold">Fix this first</h3>
              <MarkdownContent content={result.top_fix} listen={false} size="compact" />
            </div>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          {result.strengths.length > 0 && (
            <div className="space-y-2 rounded-lg border border-success/20 bg-success/5 p-3">
              <h3 className="flex items-center gap-1.5 text-sm font-semibold">
                <Check className="h-4 w-4 text-success" aria-hidden />
                Strengths
              </h3>
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {result.strengths.map((strength, index) => (
                  <li key={index}>
                    <MarkdownContent content={strength} listen={false} size="compact" />
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result.weaknesses.length > 0 && (
            <div className="space-y-2 rounded-lg border border-destructive/20 bg-destructive/5 p-3">
              <h3 className="flex items-center gap-1.5 text-sm font-semibold">
                <AlertTriangle className="h-4 w-4 text-destructive" aria-hidden />
                Weaknesses
              </h3>
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {result.weaknesses.map((weakness, index) => (
                  <li key={index}>
                    <MarkdownContent content={weakness} listen={false} size="compact" />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {result.detailed_feedback.trim() && (
          <div className="space-y-1">
            <h3 className="text-sm font-semibold">How to improve</h3>
            <div className="max-w-[75ch]">
              <MarkdownContent content={result.detailed_feedback} listen={false} size="compact" />
            </div>
          </div>
        )}

        {/* Folded, so the user can try again before reading it. Labelled, so it is not taken for the user's own answer. */}
        {result.improved_answer?.trim() && (
          <Disclosure title="Compare with a stronger answer (AI-written)">
            <p className="mb-2 text-xs text-muted-foreground">
              Written by the AI model to show the target. Use it to compare, and write your own version.
            </p>
            <div className="max-w-[75ch]">
              <MarkdownContent content={result.improved_answer} />
            </div>
          </Disclosure>
        )}

        {result.combined_analysis.trim() && (
          <Disclosure title="Full analysis">
            <div className="max-w-[75ch]">
              <MarkdownContent content={result.combined_analysis} />
            </div>
          </Disclosure>
        )}

        <p className="text-xs text-muted-foreground">AI-generated. Check the grade before you rely on it.</p>
        <ResultActions
          onRegenerate={onRegenerate}
          regenerateDisabled={regenerateDisabled}
          filename="grade"
          getText={() =>
            [
              `# Grade: ${result.score.toFixed(1)}/10 — ${result.is_target_met ? "objective met" : "objective not met"}`,
              result.top_fix?.trim() ? `## Fix this first\n${result.top_fix}` : "",
              result.combined_analysis.trim() ? `## Analysis\n${result.combined_analysis}` : "",
              result.strengths.length ? `## Strengths\n${result.strengths.map((i) => `- ${i}`).join("\n")}` : "",
              result.weaknesses.length ? `## Weaknesses\n${result.weaknesses.map((i) => `- ${i}`).join("\n")}` : "",
              result.detailed_feedback.trim() ? `## How to improve\n${result.detailed_feedback}` : "",
              result.improved_answer?.trim() ? `## A stronger answer (AI-written)\n${result.improved_answer}` : "",
            ]
              .filter(Boolean)
              .join("\n\n")
          }
        />
      </CardContent>
    </Card>
  );
}

/** Empty state with a real, labelled example, so the person sees what a grade looks like before grading. */
export function GraderExample() {
  return (
    <Card className="border-dashed">
      <CardContent className="space-y-4 p-4 sm:p-5">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Gauge className="h-4 w-4 text-muted-foreground" aria-hidden />
          No grade yet
        </div>
        <p className="text-sm text-muted-foreground">
          This is a made-up example. Yours will look like this once you grade an answer.
        </p>
        <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-3">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="text-2xl font-bold tabular-nums">4.5</span>
            <span className="text-sm text-muted-foreground">/ 10 · Partly right · Objective not met</span>
          </div>
          <div className="flex items-start gap-2">
            <Target className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
            <p className="text-sm">
              <span className="font-semibold">Fix this first: </span>
              Name the customer&apos;s frustration before you offer anything.
            </p>
          </div>
          <div className="flex items-start gap-2 text-sm text-muted-foreground">
            <Wand2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            You also get strengths, weaknesses, how to improve, and a stronger answer to compare with.
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
