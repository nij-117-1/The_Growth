// src/features/practice/observation-trainer/components/results/ObservationTrainerResult.tsx
/**
 * Training report, ordered by what helps the learner most: the score, the one thing to try next, the details
 * they missed, then the full assessment and the image description on demand.
 */
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { cn } from "@/lib/utils";
import type { TrainResponse } from "../../types";

const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 } as const;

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
}

export function ObservationTrainerResult({ result, onRegenerate, regenerating = false }: ObservationTrainerResultProps) {
  const { evaluation, image_analysis, hidden_details } = result;
  const history = result.history ?? [];
  const change = history.length > 1 ? evaluation.score - history[history.length - 2] : null;
  const missed = [...(hidden_details?.missed_items ?? [])].sort(
    (a, b) => PRIORITY_ORDER[a.scenario_priority] - PRIORITY_ORDER[b.scenario_priority]
  );

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-3 p-4 sm:p-5">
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
                {change > 0 ? `Up ${change}` : change < 0 ? `Down ${-change}` : "Same"} from last try
              </span>
            ) : null}
          </div>
          {history.length > 1 ? (
            <p className="text-xs text-muted-foreground tabular-nums">Recent scores: {history.join(" → ")}</p>
          ) : null}
          <MarkdownContent content={evaluation.feedback} listen={false} layout="prose" size="compact" className="text-sm" />
          <p className="text-xs text-muted-foreground">AI-generated estimate. Check it against the image.</p>
        </CardContent>
      </Card>

      {hidden_details ? (
        <>
          <div className="space-y-1.5 rounded-lg border border-primary/30 bg-primary/5 p-4">
            <h2 className="text-sm font-semibold">Try this next time</h2>
            <MarkdownContent content={hidden_details.training_tip} listen={false} layout="prose" size="compact" className="text-sm" />
          </div>

          <section className="space-y-2" aria-labelledby="obs-missed-heading">
            <h2 id="obs-missed-heading" className="text-base font-semibold">
              Details you missed ({missed.length})
            </h2>
            <p className="text-sm text-muted-foreground">
              {missed.length === 0
                ? "The reveal found nothing you missed."
                : `Find each one in the image. Notice them all and you could reach ${hidden_details.potential_score}/10.`}
            </p>
            <ul className="space-y-2">
              {missed.map((item, index) => (
                <li key={index} className="space-y-1 rounded-lg border border-border bg-card p-3">
                  <p className="flex flex-wrap gap-x-2 text-xs text-muted-foreground capitalize">
                    <span className={cn(item.scenario_priority === "high" && "font-semibold text-destructive")}>
                      {item.scenario_priority} priority
                    </span>
                    <span>· {item.category}</span>
                  </p>
                  <MarkdownContent content={item.detail} listen={false} layout="prose" size="compact" className="text-sm font-medium" />
                  <MarkdownContent content={item.significance} listen={false} layout="prose" size="compact" className="text-sm text-muted-foreground" />
                </li>
              ))}
            </ul>
          </section>
        </>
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
