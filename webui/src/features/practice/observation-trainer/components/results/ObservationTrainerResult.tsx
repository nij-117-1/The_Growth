// src/features/practice/observation-trainer/components/results/ObservationTrainerResult.tsx
/**
 * Displays the observation training report: evaluation, ground-truth image
 * analysis, and (when requested) the missed details.
 */
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import {
  AlertTriangle,
  Check,
  Eye,
  Lightbulb,
  Search,
  Sparkles,
  Target,
} from "lucide-react";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { cn } from "@/lib/utils";
import type { TrainResponse } from "../../types";

function Section({ icon: Icon, title, content }: { icon: typeof Check; title: string; content: string }) {
  return (
    <div className="space-y-1.5">
      <h2 className="flex items-center gap-1.5 text-sm font-semibold">
        <Icon className="h-4 w-4 text-primary" />
        {title}
      </h2>
      <MarkdownContent content={content} className="text-sm" />
    </div>
  );
}

function ListBlock({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div className="space-y-1">
      <p className="text-sm font-semibold">{title}</p>
      <ul className="list-disc space-y-1 pl-5 text-sm">
        {items.map((item) => (
          <li key={item}><MarkdownContent content={item} listen={false} className="text-sm" /></li>
        ))}
      </ul>
    </div>
  );
}

interface ObservationTrainerResultProps {
  result: TrainResponse;
  /** Scores the same image and inputs again. Omit when the inputs are no longer available. */
  onRegenerate?: () => void;
  regenerating?: boolean;
}

export function ObservationTrainerResult({ result, onRegenerate, regenerating = false }: ObservationTrainerResultProps) {
  const { evaluation, image_analysis, hidden_details } = result;
  // Theme tokens only. The middle tier uses neutral tokens because the theme has no warning colour.
  const tier =
    evaluation.score >= 7
      ? { badge: "border-success/30 bg-success/10 text-success", bar: "bg-success" }
      : evaluation.score >= 4
        ? { badge: "border-border bg-muted text-foreground", bar: "bg-muted-foreground" }
        : { badge: "border-destructive/30 bg-destructive/10 text-destructive", bar: "bg-destructive" };

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-4 p-4 sm:space-y-5 sm:p-5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-bold tabular-nums">{evaluation.score}</span>
              <span className="text-sm text-muted-foreground">/ 10</span>
            </div>
            <div className="min-w-24 flex-1">
              <div
                role="meter"
                aria-label="Observation score"
                aria-valuemin={0}
                aria-valuemax={10}
                aria-valuenow={evaluation.score}
                className="h-2.5 overflow-hidden rounded-full bg-muted"
              >
                <div className={cn("h-full rounded-full", tier.bar)} style={{ width: `${evaluation.score * 10}%` }} />
              </div>
            </div>
            <span className={cn("inline-flex items-center rounded-full border px-3 py-1 text-sm font-medium", tier.badge)}>
              {evaluation.rating}
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <p className="flex items-center gap-1.5 text-sm font-semibold">
                <Target className="h-4 w-4 text-success" /> Accuracy
              </p>
              <MarkdownContent content={evaluation.accuracy_assessment} listen={false} className="text-sm text-muted-foreground" />
            </div>
            <div className="space-y-1">
              <p className="flex items-center gap-1.5 text-sm font-semibold">
                <Target className="h-4 w-4 text-primary" /> Scenario relevance
              </p>
              <MarkdownContent content={evaluation.scenario_relevance} listen={false} className="text-sm text-muted-foreground" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 rounded-lg border border-success/20 bg-success/5 p-3">
              <p className="flex items-center gap-1.5 text-sm font-semibold">
                <Check className="h-4 w-4 text-success" /> Strengths
              </p>
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {evaluation.strengths.map((item) => (
                  <li key={item}><MarkdownContent content={item} listen={false} className="text-sm" /></li>
                ))}
              </ul>
            </div>
            <div className="space-y-2 rounded-lg border border-destructive/20 bg-destructive/5 p-3">
              <p className="flex items-center gap-1.5 text-sm font-semibold">
                <AlertTriangle className="h-4 w-4 text-destructive" /> To work on
              </p>
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {evaluation.areas_for_improvement.map((item) => (
                  <li key={item}><MarkdownContent content={item} listen={false} className="text-sm" /></li>
                ))}
              </ul>
            </div>
          </div>

          <Section icon={Search} title="Scenario feedback" content={evaluation.scenario_feedback} />
          <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 p-3 text-sm">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <MarkdownContent content={evaluation.feedback} listen={false} className="min-w-0 flex-1 text-sm" />
          </div>
          <p className="text-sm text-muted-foreground sm:text-xs">
            AI-generated estimate. Check it against the image before you rely on it.
          </p>
        </CardContent>
      </Card>

      <Disclosure
        title={
          <span className="flex items-center gap-1.5">
            <Eye className="h-4 w-4 text-primary" />
            Ground-truth analysis
          </span>
        }
      >
          <Section icon={Check} title="What is actually there" content={image_analysis.ground_truth_description} />
          <ListBlock title="Key elements" items={image_analysis.key_elements} />
          <ListBlock title="Subtle details" items={image_analysis.subtle_details} />
      </Disclosure>

      {hidden_details && (
        <Disclosure
          defaultOpen
          title={
            <span className="flex items-center gap-1.5">
              <Lightbulb className="h-4 w-4 text-primary" />
              Details you missed
            </span>
          }
        >
            <div className="space-y-2">
              {hidden_details.missed_items.length === 0 ? (
                <p className="text-sm text-muted-foreground">The reveal found no details you missed in this image.</p>
              ) : null}
              {hidden_details.missed_items.map((item, index) => (
                <div key={index} className="rounded-lg border border-border bg-muted/40 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <div className="text-sm font-medium">
                      <span className="block capitalize text-muted-foreground">[{item.category}]</span>
                      <MarkdownContent content={item.detail} listen={false} className="text-sm font-medium" />
                    </div>
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 text-xs font-medium capitalize",
                        item.scenario_priority === "high"
                          ? "border-destructive/30 bg-destructive/10 text-destructive"
                          : item.scenario_priority === "medium"
                            ? "border-border bg-muted text-foreground"
                            : "border-border bg-background text-muted-foreground"
                      )}
                    >
                      {item.scenario_priority}
                    </span>
                  </div>
                  <MarkdownContent content={item.significance} listen={false} className="mt-1 text-sm text-muted-foreground" />
                </div>
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5 rounded-lg border border-border bg-muted/40 p-3">
                <p className="text-sm font-semibold">Potential score</p>
                <p className="text-sm">
                  {hidden_details.potential_score}/10 if you notice these —
                </p>
                <MarkdownContent content={hidden_details.skill_gap} listen={false} className="text-sm text-muted-foreground" />
              </div>
              <div className="space-y-1.5 rounded-lg border border-border bg-muted/40 p-3">
                <p className="text-sm font-semibold">Training tip</p>
                <MarkdownContent content={hidden_details.training_tip} listen={false} className="text-sm" />
              </div>
            </div>
            <div className="space-y-1.5 rounded-lg border border-primary/20 bg-primary/5 p-3">
              <p className="text-sm font-semibold">Practice exercise</p>
              <MarkdownContent content={hidden_details.practice_exercise} listen={false} className="text-sm" />
            </div>
            <MarkdownContent content={hidden_details.encouragement} listen={false} className="italic text-muted-foreground" />
        </Disclosure>
      )}

      <ResultActions
        filename="observation-report"
        onRegenerate={onRegenerate}
        regenerateDisabled={regenerating}
        getText={() =>
          [
            `# Observation report — ${evaluation.score}/10 (${evaluation.rating})`,
            `**Accuracy:** ${evaluation.accuracy_assessment}`,
            `**Scenario relevance:** ${evaluation.scenario_relevance}`,
            `**Strengths:**\n${evaluation.strengths.map((i) => `- ${i}`).join("\n")}`,
            `**To work on:**\n${evaluation.areas_for_improvement.map((i) => `- ${i}`).join("\n")}`,
            `**Feedback:** ${evaluation.feedback}`,
            `## What is actually there\n${image_analysis.ground_truth_description}`,
            hidden_details
              ? `## Details you missed\n${hidden_details.missed_items.map((m) => `- [${m.category}] ${m.detail} — ${m.significance}`).join("\n")}\n\n**Tip:** ${hidden_details.training_tip}`
              : "",
          ]
            .filter(Boolean)
            .join("\n\n")
        }
      />
    </div>
  );
}
