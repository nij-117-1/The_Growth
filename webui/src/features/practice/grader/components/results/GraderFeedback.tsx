// src/features/practice/grader/components/results/GraderFeedback.tsx
/**
 * Presentational grader output, most useful first: score, the one thing to fix, strengths and
 * weaknesses, how to improve, then the folded stronger answer and analysis. Shared between the
 * standalone Performance Grader page and the Theoretical question page.
 */
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { cn } from "@/lib/utils";
import { AlertTriangle, Check, CheckCircle2, Target, XCircle } from "lucide-react";
import type { GradingResponse } from "../../types";

function scoreTone(score: number): { color: string; text: string } {
  // --success and --destructive are the app's theme tokens (light and dark). There is no warning token yet, so amber stays literal.
  if (score >= 7) return { color: "bg-success", text: "text-success" };
  if (score >= 4) return { color: "bg-amber-500", text: "text-amber-600 dark:text-amber-400" };
  return { color: "bg-destructive", text: "text-destructive" };
}

interface GraderFeedbackProps {
  result: GradingResponse;
  /** Optional. When passed, the result toolbar shows Regenerate. Callers that omit it are unchanged. */
  onRegenerate?: () => void;
  regenerateDisabled?: boolean;
  /** Optional. The score of the last attempt at the same question. */
  previousScore?: number;
}

export function GraderFeedback({ result, onRegenerate, regenerateDisabled, previousScore }: GraderFeedbackProps) {
  const tone = scoreTone(result.score);

  return (
    <Card>
      <CardContent className="space-y-4 p-4 sm:space-y-5 sm:p-5">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-baseline gap-1">
            <span className={cn("text-3xl font-bold tabular-nums", tone.text)}>
              {result.score.toFixed(1)}
            </span>
            <span className="text-sm text-muted-foreground">/ 10</span>
          </div>
          <div className="min-w-24 flex-1">
            <div className="h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden>
              <div
                className={cn("h-full rounded-full transition-all", tone.color)}
                style={{ width: `${Math.max(4, result.score * 10)}%` }}
              />
            </div>
          </div>
          {result.is_target_met ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-3 py-1 text-sm font-medium text-success">
              <CheckCircle2 className="h-4 w-4" />
              Objective met
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-destructive/30 bg-destructive/10 px-3 py-1 text-sm font-medium text-destructive">
              <XCircle className="h-4 w-4" />
              Objective not met
            </span>
          )}
        </div>

        {previousScore !== undefined && (
          <p className="text-sm text-muted-foreground">
            Last try on this question: <span className="font-medium tabular-nums text-foreground">{previousScore.toFixed(1)}</span>
            {result.score > previousScore && ` · up ${(result.score - previousScore).toFixed(1)}`}
            {result.score < previousScore && ` · down ${(previousScore - result.score).toFixed(1)}`}
          </p>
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
                <Check className="h-4 w-4 text-success" />
                Strengths
              </h3>
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {result.strengths.map((strength, index) => (
                  <li key={index}><MarkdownContent content={strength} listen={false} size="compact" /></li>
                ))}
              </ul>
            </div>
          )}

          {result.weaknesses.length > 0 && (
            <div className="space-y-2 rounded-lg border border-destructive/20 bg-destructive/5 p-3">
              <h3 className="flex items-center gap-1.5 text-sm font-semibold">
                <AlertTriangle className="h-4 w-4 text-destructive" />
                Weaknesses
              </h3>
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {result.weaknesses.map((weakness, index) => (
                  <li key={index}><MarkdownContent content={weakness} listen={false} size="compact" /></li>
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

        {/* Folded, so the user can try again before reading it. */}
        {result.improved_answer?.trim() && (
          <Disclosure title="Compare with a stronger answer">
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
              result.improved_answer?.trim() ? `## A stronger answer\n${result.improved_answer}` : "",
            ]
              .filter(Boolean)
              .join("\n\n")
          }
        />
      </CardContent>
    </Card>
  );
}
