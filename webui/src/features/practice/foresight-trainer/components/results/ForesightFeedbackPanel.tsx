// src/features/practice/foresight-trainer/components/results/ForesightFeedbackPanel.tsx
/**
 * Coach feedback on the latest draft or commit. The score, the blind spots, and one question show
 * first; the rest is collapsed. An option's hidden trade-off shows only once it has been committed.
 */
"use client";

import { ArrowUp, Lightbulb, Sparkles, ThumbsDown, ThumbsUp, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Disclosure } from "@/features/practice/components/Disclosure";
import type { ForesightSession, ReviewRating, Scores } from "../../types";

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
        <li key={key} className="grid grid-cols-[7.5rem_1fr_2.75rem] items-center gap-2">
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

/** Yes or no on whether the review helped. The answer stays in this session on this device. */
function ReviewRatingRow({ rating, onRate }: { rating: ReviewRating | null; onRate: (rating: ReviewRating) => void }) {
  const options: { value: ReviewRating; label: string; icon: LucideIcon }[] = [
    { value: "helpful", label: "Helpful", icon: ThumbsUp },
    { value: "not_helpful", label: "Not helpful", icon: ThumbsDown },
  ];
  return (
    <div className="flex flex-wrap items-center gap-2">
      <p className="mr-1 text-sm text-muted-foreground">Was this useful?</p>
      {options.map(({ value, label, icon: Icon }) => (
        <Button
          key={value}
          type="button"
          variant={rating === value ? "secondary" : "outline"}
          size="sm"
          aria-pressed={rating === value}
          onClick={() => onRate(value)}
          className="h-11 sm:h-11 gap-1.5 lg:h-8"
        >
          <Icon className="h-4 w-4" />
          {label}
        </Button>
      ))}
    </div>
  );
}

function Points({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="space-y-1">
      <h3 className="text-sm font-semibold">{title}</h3>
      <ul className="list-disc space-y-1 pl-5 text-sm">
        {items.map((item, index) => (
          <li key={index} className="break-words">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

function backToDecision() {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById("foresight_reasoning")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
}

export function CoachPanel({ session, onRate }: { session: ForesightSession; onRate: (rating: ReviewRating) => void }) {
  const { review, reviewRating, sceneNumber, complete } = session;
  // A review of an earlier scene, or of the last one once finished, is of a committed decision.
  const committed = review !== null && (complete || review.scene_number < sceneNumber);
  const more: [string, string][] = review
    ? [
        ["Thinking pattern", review.thinking_pattern],
        ["One lesson", review.one_lesson],
        ["Bias check", review.bias_alert],
        ["Stretch next time", review.growth_edge],
        ["What that option gave up", committed ? review.hidden_tradeoff : ""],
      ]
    : [];

  return (
    <aside
      id="foresight-feedback"
      aria-label="Coach feedback"
      className="min-w-0 scroll-mt-[calc(var(--navbar-height,4rem)+1rem)]"
    >
      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <h2 className="flex items-center gap-1.5 text-sm font-semibold">
            <Sparkles className="h-4 w-4 text-primary" aria-hidden />
            Coach
          </h2>

          {review ? (
            <>
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  Scene {review.scene_number} · {committed ? "committed" : "draft, not committed"}
                </p>
                <p className="break-words text-sm font-medium">{review.choice}</p>
              </div>
              <p className="flex items-baseline gap-2">
                <span className="text-3xl font-bold tabular-nums">{review.overall_score.toFixed(1)}</span>
                <span className="text-sm text-muted-foreground">/ 10 for your thinking</span>
              </p>
              <ScoreBars scores={review.scores} />
              <div className="space-y-1.5 rounded-lg border border-primary/20 bg-primary/5 p-3">
                <p className="flex items-center gap-1.5 text-sm font-semibold">
                  <Lightbulb className="h-4 w-4 text-primary" aria-hidden /> Ask yourself
                </p>
                <MarkdownContent content={review.coaching_question} layout="prose" size="compact" listen={false} />
              </div>
              <Points title="What you missed" items={review.blind_spots} />
              <Points title="What worked" items={review.strengths} />
              <Disclosure title="Go deeper">
                <dl className="space-y-2">
                  {more
                    .filter(([, value]) => value)
                    .map(([title, value]) => (
                      <div key={title}>
                        <dt className="font-semibold">{title}</dt>
                        <dd className="break-words">{value}</dd>
                      </div>
                    ))}
                </dl>
              </Disclosure>
              <p className="text-xs text-muted-foreground">AI-generated. Scores are a coaching aid, not a grade.</p>
              <ReviewRatingRow rating={reviewRating} onRate={onRate} />
              {/* Phones: the review sits below the decision, so give a way back up to commit it. */}
              {!committed && !complete && (
                <Button type="button" variant="outline" className="h-11 w-full gap-2 sm:h-11 lg:hidden" onClick={backToDecision}>
                  <ArrowUp className="h-4 w-4" aria-hidden />
                  Back to my decision
                </Button>
              )}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              Choose an option and say why. The coach scores your thinking on foresight, empathy, creativity, risk
              and logic, and names what you missed.
            </p>
          )}
        </CardContent>
      </Card>
    </aside>
  );
}
