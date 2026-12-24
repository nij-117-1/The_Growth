// src/features/practice/grader/components/results/GraderFeedback.tsx
/**
 * Presentational grader output: score bar, objective status, analysis,
 * strengths, weaknesses, and constructive feedback. Shared between the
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
}

export function GraderFeedback({ result, onRegenerate, regenerateDisabled }: GraderFeedbackProps) {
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
            <div className="h-2.5 overflow-hidden rounded-full bg-muted">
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

        {result.combined_analysis.trim() && (
          <Disclosure title="Analysis" defaultOpen>
            <div className="max-w-[75ch]">
              <MarkdownContent content={result.combined_analysis} />
            </div>
          </Disclosure>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          {result.strengths.length > 0 && (
            <div className="space-y-2 rounded-lg border border-success/20 bg-success/5 p-3">
              <h3 className="flex items-center gap-1.5 text-sm font-semibold">
                <Check className="h-4 w-4 text-success" />
                Strengths
              </h3>
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {result.strengths.map((strength) => (
                  <li key={strength}><MarkdownContent content={strength} listen={false} className="text-sm" /></li>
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
                {result.weaknesses.map((weakness) => (
                  <li key={weakness}><MarkdownContent content={weakness} listen={false} className="text-sm" /></li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {result.detailed_feedback.trim() && (
          <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 p-3 text-sm">
            <Target className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <MarkdownContent content={result.detailed_feedback} listen={false} className="min-w-0 flex-1 text-sm" />
          </div>
        )}
        <ResultActions
          onRegenerate={onRegenerate}
          regenerateDisabled={regenerateDisabled}
          filename="grade"
          getText={() =>
            [
              `# Grade: ${result.score.toFixed(1)}/10 — ${result.is_target_met ? "objective met" : "objective not met"}`,
              result.combined_analysis.trim() ? `## Analysis\n${result.combined_analysis}` : "",
              result.strengths.length ? `## Strengths\n${result.strengths.map((i) => `- ${i}`).join("\n")}` : "",
              result.weaknesses.length ? `## Weaknesses\n${result.weaknesses.map((i) => `- ${i}`).join("\n")}` : "",
              result.detailed_feedback.trim() ? `## Feedback\n${result.detailed_feedback}` : "",
            ]
              .filter(Boolean)
              .join("\n\n")
          }
        />
      </CardContent>
    </Card>
  );
}
