// src/features/practice/foresight-trainer/components/results/ForesightFeedbackPanel.tsx
/**
 * Coach feedback and the end-of-scenario report. It sits below the composer, never inside the chat.
 * The coaching question and the scores show first; the rest is collapsed. "What happened" appears only
 * after a commit.
 */
"use client";

import { AlertTriangle, Check, Lightbulb, Loader2, Scissors, Sparkles, type LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { cn } from "@/lib/utils";
import { transcriptMarkdown } from "../../lib/session";
import type { CoachReview, Consequences, ForesightSession, Scores } from "../../types";
import type { PendingAction } from "./ForesightBoard";

const dimensionLabels: Record<keyof Scores, string> = {
  foresight: "Foresight",
  empathy: "Empathy",
  creativity: "Creativity",
  risk_awareness: "Risk awareness",
  reasoning_quality: "Reasoning quality",
};

function ScoreBars({ scores }: { scores: Scores }) {
  return (
    <ul className="space-y-2 text-sm">
      {(Object.keys(dimensionLabels) as (keyof Scores)[]).map((key) => (
        <li key={key} className="grid grid-cols-[8.5rem_1fr_2.5rem] items-center gap-2">
          <span className="text-muted-foreground">{dimensionLabels[key]}</span>
          <span aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-muted">
            <span className="block h-full rounded-full bg-primary" style={{ width: `${scores[key] * 10}%` }} />
          </span>
          <span className="text-right font-medium tabular-nums">{scores[key]}/10</span>
        </li>
      ))}
    </ul>
  );
}

function ListBlock({ title, items, icon: Icon, tone }: { title: string; items: string[]; icon: LucideIcon; tone: string }) {
  if (items.length === 0) return null;
  return (
    <div className="space-y-1">
      <p className="flex items-center gap-1.5 text-sm font-semibold">
        <Icon className={cn("h-4 w-4", tone)} /> {title}
      </p>
      <ul className="list-disc space-y-1 pl-5 text-sm">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

function ReviewBody({ review, consequences }: { review: CoachReview; consequences: Consequences | null }) {
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <p className="text-xs font-medium text-muted-foreground">Scene {review.scene_number} · your choice</p>
        <p className="text-sm font-medium">{review.choice}</p>
      </div>

      <div className="flex items-baseline gap-2">
        <span className="text-3xl font-bold tabular-nums">{review.overall_score.toFixed(1)}</span>
        <span className="text-sm text-muted-foreground">/ 10 overall</span>
      </div>

      <ScoreBars scores={review.scores} />

      <div className="space-y-1.5 rounded-lg border border-primary/20 bg-primary/5 p-3">
        <p className="flex items-center gap-1.5 text-sm font-semibold">
          <Lightbulb className="h-4 w-4 text-primary" /> A question to hold
        </p>
        <p className="text-sm">{review.coaching_question}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <ListBlock title="What worked" items={review.strengths} icon={Check} tone="text-emerald-500" />
        <ListBlock title="Blind spots" items={review.blind_spots} icon={Scissors} tone="text-red-500" />
      </div>

      <details className="group rounded-lg border border-border">
        <summary className="cursor-pointer select-none rounded-lg px-3 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          Full review
        </summary>
        <dl className="space-y-2 border-t border-border p-3 text-sm">
          <div>
            <dt className="text-xs font-medium text-muted-foreground">Thinking pattern</dt>
            <dd>{review.thinking_pattern}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-muted-foreground">One lesson</dt>
            <dd>{review.one_lesson}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-muted-foreground">Bias alert</dt>
            <dd>{review.bias_alert}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-muted-foreground">Growth edge</dt>
            <dd>{review.growth_edge}</dd>
          </div>
          {review.hidden_tradeoff && (
            <div>
              <dt className="text-xs font-medium text-muted-foreground">What that option gave up</dt>
              <dd>{review.hidden_tradeoff}</dd>
            </div>
          )}
        </dl>
      </details>

      {consequences && (
        <details className="group rounded-lg border border-border" open>
          <summary className="cursor-pointer select-none rounded-lg px-3 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            What happened
          </summary>
          <div className="space-y-3 border-t border-border p-3 text-sm">
            <ListBlock title="Right away" items={consequences.immediate_effects} icon={Check} tone="text-muted-foreground" />
            <ListBlock title="Later" items={consequences.delayed_effects} icon={Check} tone="text-muted-foreground" />
            <p>
              <span className="font-medium">Hidden variable revealed:</span> {consequences.hidden_reveal}
            </p>
            <p>
              <span className="font-medium">New complication:</span> {consequences.new_complication}
            </p>
          </div>
        </details>
      )}
    </div>
  );
}

interface ForesightFeedbackPanelProps {
  session: ForesightSession;
  pending: PendingAction;
}

export function ForesightFeedbackPanel({ session, pending }: ForesightFeedbackPanelProps) {
  const { review, consequences, report, history, complete } = session;

  return (
    <div className="space-y-4">
      {complete && report && (
        <Card>
          <CardContent className="space-y-4 p-4 sm:p-5">
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">Scenario report</p>
              <p className="text-lg font-bold">{report.archetype}</p>
              <p className="text-sm text-muted-foreground">
                Skill assessment: <span className="capitalize">{report.skill_assessment}</span>
              </p>
            </div>
            <p className="text-sm">{report.overall_growth}</p>
            <div className="space-y-1.5 rounded-lg border border-primary/20 bg-primary/5 p-3">
              <p className="text-sm font-semibold">Work on next</p>
              <p className="text-sm">{report.recommended_focus}</p>
            </div>
            <details className="group rounded-lg border border-border">
              <summary className="cursor-pointer select-none rounded-lg px-3 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                Patterns and best moment
              </summary>
              <dl className="space-y-2 border-t border-border p-3 text-sm">
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">Dominant pattern</dt>
                  <dd>{report.dominant_pattern}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">Critical blind spot</dt>
                  <dd>{report.critical_blind_spot}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">Underused strengths</dt>
                  <dd>{report.underused_strengths.join("; ")}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">Best moment</dt>
                  <dd>{report.best_moment}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">Score trend</dt>
                  <dd>{report.score_trend}</dd>
                </div>
              </dl>
            </details>
            <ResultActions filename="foresight-scenario" getText={() => transcriptMarkdown(session)} />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-sm font-semibold">
              <Sparkles className="h-4 w-4 text-primary" />
              Coach feedback
            </p>
            {history.length > 0 && (
              <ol
                aria-label={`Overall scores for committed scenes: ${history.map((h) => h.overall_score.toFixed(1)).join(", ")}`}
                className="flex flex-wrap items-center gap-1.5"
              >
                {history.map((record) => (
                  <li
                    key={record.scene_number}
                    aria-hidden="true"
                    title={`Scene ${record.scene_number}: ${record.overall_score.toFixed(1)}/10`}
                    className="flex h-7 min-w-7 items-center justify-center rounded-full border border-border px-1.5 text-xs font-bold tabular-nums"
                  >
                    {record.overall_score.toFixed(1)}
                  </li>
                ))}
              </ol>
            )}
          </div>

          {pending === "review" && (
            <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              The coach is reviewing your draft. The story has not moved.
            </p>
          )}
          {pending === "commit" && (
            <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              {complete ? "Writing your report…" : "The coach is writing what happens and the next scene…"}
            </p>
          )}

          {review ? (
            <ReviewBody review={review} consequences={consequences} />
          ) : (
            pending === null && (
              <p className="flex items-start gap-2 text-sm text-muted-foreground">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                Get coach feedback on a draft, or commit a decision, to see the review here. The review stays out of
                the story.
              </p>
            )
          )}
        </CardContent>
      </Card>
    </div>
  );
}
