// src/features/practice/observation-trainer/components/results/ObservationTrainerResult.tsx
/**
 * Training report, ordered by what helps the learner most: the score, a second look for the details they
 * missed, the one thing to try next, recurring blind spots, then the full assessment and the image description on demand.
 */
"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { cn } from "@/lib/utils";
import { blindSpots } from "../../lib/training";
import type { SecondLookMark, TrainResponse } from "../../types";
import { SecondLook } from "./SecondLook";

function Block({ title, content }: { title: string; content: string }) {
  return (
    <div className="space-y-1">
      <h3 className="text-sm font-semibold">{title}</h3>
      <MarkdownContent content={content} listen={false} layout="prose" size="compact" className="text-sm" />
    </div>
  );
}

function ListBlock({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div className="space-y-1">
      <h3 className="text-sm font-semibold">{title}</h3>
      <ul className="list-disc space-y-1 pl-5 text-sm">
        {items.map((item, index) => (
          <li key={index}>
            <MarkdownContent content={item} listen={false} layout="prose" size="compact" className="text-sm" />
          </li>
        ))}
      </ul>
    </div>
  );
}

const bullets = (items: string[]) => items.map((item) => `- ${item}`).join("\n");

function toMarkdown({ evaluation, image_analysis, hidden_details }: TrainResponse): string {
  return [
    `# Observation report: ${evaluation.score}/10 (${evaluation.rating})`,
    hidden_details ? `## Try this next time\n${hidden_details.training_tip}\n\n${hidden_details.practice_exercise}` : "",
    hidden_details?.missed_items.length
      ? `## Details you missed\n${bullets(hidden_details.missed_items.map((m) => `[${m.category}] ${m.detail}: ${m.significance}`))}`
      : "",
    `## Feedback\n${evaluation.feedback}`,
    `### Accuracy\n${evaluation.accuracy_assessment}`,
    `### Scenario relevance\n${evaluation.scenario_relevance}`,
    `### Strengths\n${bullets(evaluation.strengths)}`,
    `### To work on\n${bullets(evaluation.areas_for_improvement)}`,
    `## What is actually there\n${image_analysis.ground_truth_description}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

interface ObservationTrainerResultProps {
  result: TrainResponse;
  /** Scores the same image and inputs again. Omit when the inputs are no longer available. */
  onRegenerate?: () => void;
  regenerating?: boolean;
  onMark?: (index: number, mark: SecondLookMark) => void;
  /** Starts the next round with this kind of detail as the focus. */
  onFocus?: (category: string) => void;
}

export function ObservationTrainerResult({ result, onRegenerate, regenerating = false, onMark, onFocus }: ObservationTrainerResultProps) {
  const { evaluation, image_analysis, hidden_details } = result;
  const history = result.history ?? [];
  const change = history.length > 1 ? evaluation.score - history[history.length - 2] : null;
  const spots = blindSpots(result.missed_rounds ?? []);

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-3 px-4 sm:px-5">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <p>
              <span className="text-4xl font-bold tabular-nums">{evaluation.score}</span>
              <span className="text-sm text-muted-foreground"> / 10</span>
            </p>
            <span className="rounded-full border border-border bg-muted px-3 py-0.5 text-sm font-medium">
              {evaluation.rating}
            </span>
            {change !== null ? (
              <span className={cn("text-sm font-medium", change > 0 ? "text-success" : "text-muted-foreground")}>
                {change > 0 ? `Up ${change} from last try` : change < 0 ? `Down ${-change} from last try` : "Same as last try"}
              </span>
            ) : null}
          </div>
          {history.length > 1 ? (
            <div className="space-y-1">
              <div className="flex h-10 items-end gap-1" aria-hidden>
                {history.map((score, index) => (
                  <span
                    key={index}
                    className={cn("w-4 rounded-sm", index === history.length - 1 ? "bg-primary" : "bg-muted-foreground/40")}
                    style={{ height: `${score * 10}%` }}
                  />
                ))}
              </div>
              <p className="text-xs text-muted-foreground tabular-nums">Recent scores: {history.join(" → ")}</p>
            </div>
          ) : null}
          <MarkdownContent content={evaluation.feedback} listen={false} layout="prose" size="compact" className="text-sm" />
          <p className="text-xs text-muted-foreground">AI-generated estimate. Check it against the image.</p>
        </CardContent>
      </Card>

      {hidden_details ? (
        <>
          <SecondLook
            key={hidden_details.missed_items.map((item) => item.detail).join("|")}
            items={hidden_details.missed_items}
            potentialScore={hidden_details.potential_score}
            marks={result.second_look}
            onMark={onMark}
          />
          <div className="space-y-1.5 rounded-lg border border-primary/30 bg-primary/5 p-4">
            <h2 className="text-sm font-semibold">Try this next time</h2>
            <MarkdownContent content={hidden_details.training_tip} listen={false} layout="prose" size="compact" className="text-sm" />
          </div>
        </>
      ) : null}

      {spots.length > 0 ? (
        <section className="space-y-2 rounded-lg border border-border p-4" aria-labelledby="obs-spots-heading">
          <h2 id="obs-spots-heading" className="text-sm font-semibold">
            Your blind spots
          </h2>
          <ul className="space-y-2">
            {spots.map((spot) => (
              <li key={spot.category} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span>
                  <span className="font-medium capitalize">{spot.category}</span>
                  <span className="text-muted-foreground">
                    {" "}
                    · missed in {spot.rounds} of your last {result.missed_rounds?.length} rounds
                  </span>
                </span>
                {onFocus ? (
                  <Button type="button" variant="outline" className="min-h-11 sm:min-h-8" onClick={() => onFocus(spot.category)}>
                    Focus next round on this
                    <span className="sr-only">: {spot.category}</span>
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <Disclosure title="Full assessment" defaultOpen={!hidden_details}>
        <ListBlock title="Strengths" items={evaluation.strengths} />
        <ListBlock title="To work on" items={evaluation.areas_for_improvement} />
        <Block title="Accuracy" content={evaluation.accuracy_assessment} />
        <Block title="Scenario relevance" content={evaluation.scenario_relevance} />
        <Block title="For this scenario" content={evaluation.scenario_feedback} />
        {hidden_details ? (
          <>
            <Block title="Skill gap" content={hidden_details.skill_gap} />
            <Block title="Practice exercise" content={hidden_details.practice_exercise} />
            <MarkdownContent content={hidden_details.encouragement} listen={false} layout="prose" size="compact" className="text-sm text-muted-foreground" />
          </>
        ) : null}
      </Disclosure>

      <Disclosure title="What is actually in the image">
        <MarkdownContent content={image_analysis.ground_truth_description} layout="prose" size="compact" className="text-sm" />
        <ListBlock title="Key elements" items={image_analysis.key_elements} />
        <ListBlock title="Subtle details" items={image_analysis.subtle_details} />
      </Disclosure>

      <ResultActions
        filename="observation-report"
        onRegenerate={onRegenerate}
        regenerateDisabled={regenerating}
        getText={() => toMarkdown(result)}
      />
    </div>
  );
}
