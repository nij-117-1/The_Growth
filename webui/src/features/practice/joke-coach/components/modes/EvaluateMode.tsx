// src/features/practice/joke-coach/components/modes/EvaluateMode.tsx
/**
 * Evaluate mode: structured feedback and scores for a joke. Can take a joke handed over from
 * another mode, and can send the joke on to Rewrite.
 */
"use client";

import { useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ArrowRight, ClipboardCheck } from "lucide-react";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { InputField, TextareaField } from "@/features/learning/explainer/components/fields";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { evaluateJokeAction } from "../../actions";
import {
  EvaluateJokeFormSchema,
  type EvaluateJokeFormValues,
  type EvaluateJokeResponse,
  type JokeHandoff,
  type JokeMode,
} from "../../types";
import { CustomSelectField } from "@/features/practice/components/fields/CustomSelectField";
import { audienceOptions } from "../../lib/options";
import { AiLabel } from "../AiNotice";
import { ModeLayout } from "../ModeLayout";
import { humanize } from "../../lib/labels";

const STORAGE_KEY = "practice.joke-coach.evaluate.v1";

const DEFAULTS: EvaluateJokeFormValues = {
  joke: "Why do programmers prefer dark mode? Because light attracts bugs.",
  intended_audience: "random",
  context: "open mic night",
};

function ScoreBar({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold tabular-nums">{value.toFixed(1)}/10</span>
      </div>
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={10}
        aria-valuenow={value}
        aria-valuetext={`${value.toFixed(1)} out of 10`}
        className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full rounded-full bg-primary"
          style={{ width: `${Math.min(100, (value / 10) * 100)}%` }}
        />
      </div>
    </div>
  );
}

interface EvaluateModeProps {
  /** A joke sent from another mode. Fills The Joke field when it arrives. */
  incoming?: JokeHandoff | null;
  onSendTo: (to: JokeMode, joke: string) => void;
}

export function EvaluateMode({ incoming, onSendTo }: EvaluateModeProps) {
  const persisted = usePersistedForm<EvaluateJokeFormValues, EvaluateJokeResponse>({
    schema: EvaluateJokeFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const tool = useToolRequest<EvaluateJokeFormValues, EvaluateJokeResponse>({
    run: evaluateJokeAction,
    onSuccess: persisted.setResult,
  });

  // Runs after the draft is restored (the hook's effects come first), so the handed-over joke wins.
  const { setValue } = persisted.form;
  useEffect(() => {
    if (incoming) setValue("joke", incoming.joke, { shouldDirty: true });
  }, [incoming, setValue]);

  const errors = persisted.form.formState.errors;
  const result = tool.data ?? persisted.result;
  const regenerate = () => {
    void persisted.form.handleSubmit(tool.execute)();
  };

  return (
    <ModeLayout
      status={persisted.status}
      onReset={persisted.resetDraft}
      onClear={persisted.clearDraft}
      disabled={tool.isPending}
      onCancel={tool.cancel}
      announce={tool.data ? "Evaluation ready." : ""}
      resultVersion={tool.data}
      form={
        <form onSubmit={persisted.form.handleSubmit(tool.execute)} className="space-y-4">
          <TextareaField
            label="The Joke"
            htmlFor="joke_text"
            placeholder="Paste the complete joke text."
            disabled={tool.isPending}
            {...persisted.form.register("joke")}
            error={errors.joke?.message}
          />
          <CustomSelectField
            label="Intended Audience"
            name="intended_audience"
            htmlFor="joke_audience"
            control={persisted.form.control}
            options={audienceOptions}
            disabled={tool.isPending}
            error={errors.intended_audience?.message}
            placeholder="Choose an audience"
            customPlaceholder="e.g. hospital staff, book club"
          />
          <InputField
            label="Context (optional)"
            htmlFor="joke_context"
            placeholder="e.g. open mic night, family dinner"
            disabled={tool.isPending}
            {...persisted.form.register("context")}
            error={errors.context?.message}
          />
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel="Evaluate joke"
            submitPendingLabel="Scoring your joke…"
          />
        </form>
      }
      result={
        result ? (
          <Card>
            <CardContent className="space-y-5 p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">Overall score</p>
                <Badge variant={result.is_recommended ? "default" : "secondary"}>
                  {result.is_recommended ? "Stage-ready" : "Keep polishing"}
                </Badge>
              </div>
              <p className="text-center text-4xl font-bold tabular-nums">
                {result.overall_score.toFixed(1)}
                <span className="text-lg text-muted-foreground">/10</span>
              </p>
              <div className="space-y-3">
                <ScoreBar label="Humor" value={result.humor_score} />
                <ScoreBar label="Originality" value={result.originality_score} />
                <ScoreBar label="Delivery" value={result.delivery_score} />
              </div>
              <div>
                <p className="mb-1 text-sm text-muted-foreground">
                  Appropriateness:{" "}
                  <span className="font-medium text-foreground">{humanize(result.appropriateness)}</span>
                </p>
              </div>
              <div>
                <p className="mb-1 text-sm font-medium">Strengths</p>
                <ul className="list-inside list-disc space-y-0.5 text-sm text-muted-foreground">
                  {result.strengths.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="mb-1 text-sm font-medium">Weaknesses</p>
                <ul className="list-inside list-disc space-y-0.5 text-sm text-muted-foreground">
                  {result.weaknesses.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg bg-muted/50 p-3">
                <MarkdownContent content={result.feedback} className="text-sm" enableMath={false} />
              </div>
              <AiLabel />
              <ResultActions
                getText={() =>
                  [
                    `Overall score: ${result.overall_score.toFixed(1)}/10`,
                    `Humor: ${result.humor_score.toFixed(1)}`,
                    `Originality: ${result.originality_score.toFixed(1)}`,
                    `Delivery: ${result.delivery_score.toFixed(1)}`,
                    "",
                    "Strengths:",
                    ...result.strengths.map((item) => `- ${item}`),
                    "",
                    "Weaknesses:",
                    ...result.weaknesses.map((item) => `- ${item}`),
                    "",
                    result.feedback,
                  ].join("\n")
                }
                filename="joke-evaluation"
                onRegenerate={regenerate}
                disabled={tool.isPending}
              />
              <div className="flex flex-wrap items-center gap-2 border-t pt-4">
                <Button
                  type="button"
                  variant="ghost"
                  className="h-11 gap-1.5 sm:h-8"
                  onClick={() => onSendTo("rewrite", persisted.form.getValues("joke"))}
                >
                  Rewrite this joke
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <EmptyResult
            icon={ClipboardCheck}
            title="No feedback yet"
            description="Paste a joke to get scores and structured feedback."
          />
        )
      }
    />
  );
}
