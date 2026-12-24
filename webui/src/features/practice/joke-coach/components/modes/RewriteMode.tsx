// src/features/practice/joke-coach/components/modes/RewriteMode.tsx
/**
 * Rewrite mode: improve a joke toward a specific goal. Can take a joke handed over from another
 * mode, and can send the rewritten joke back to Evaluate.
 */
"use client";

import { useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ArrowRight, PenTool } from "lucide-react";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { TextareaField } from "@/features/learning/explainer/components/fields";
import { CustomSelectField } from "@/features/practice/components/fields/CustomSelectField";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { rewriteJokeAction } from "../../actions";
import {
  RewriteJokeFormSchema,
  type JokeHandoff,
  type JokeMode,
  type RewriteJokeFormValues,
  type RewriteJokeResponse,
} from "../../types";
import { audienceOptions, improvementGoalOptions } from "../../lib/options";
import { AiLabel } from "../AiNotice";
import { SaveJokeButton } from "../SaveJokeButton";
import { ModeLayout } from "../ModeLayout";

const STORAGE_KEY = "practice.joke-coach.rewrite.v1";

const DEFAULTS: RewriteJokeFormValues = {
  original_joke: "Why do programmers prefer dark mode? Because light attracts bugs.",
  improvement_goal: "random",
  target_audience: "random",
};

interface RewriteModeProps {
  /** A joke sent from another mode. Fills the Original Joke field when it arrives. */
  incoming?: JokeHandoff | null;
  onSendTo: (to: JokeMode, joke: string) => void;
}

export function RewriteMode({ incoming, onSendTo }: RewriteModeProps) {
  const persisted = usePersistedForm<RewriteJokeFormValues, RewriteJokeResponse>({
    schema: RewriteJokeFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const tool = useToolRequest<RewriteJokeFormValues, RewriteJokeResponse>({
    run: rewriteJokeAction,
    onSuccess: persisted.setResult,
  });

  // Runs after the draft is restored (the hook's effects come first), so the handed-over joke wins.
  const { setValue } = persisted.form;
  useEffect(() => {
    if (incoming) setValue("original_joke", incoming.joke, { shouldDirty: true });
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
      announce={tool.data ? "Rewrite ready." : ""}
      resultVersion={tool.data}
      form={
        <form onSubmit={persisted.form.handleSubmit(tool.execute)} className="space-y-4">
          <TextareaField
            label="Original Joke"
            htmlFor="rewrite_original"
            placeholder="Paste the joke you want to improve."
            disabled={tool.isPending}
            {...persisted.form.register("original_joke")}
            error={errors.original_joke?.message}
          />
          <CustomSelectField
            label="Improvement Goal"
            name="improvement_goal"
            htmlFor="rewrite_goal"
            control={persisted.form.control}
            options={improvementGoalOptions}
            disabled={tool.isPending}
            error={errors.improvement_goal?.message}
            placeholder="Choose a goal"
            customPlaceholder="e.g. punchier tag, fits a kids' show"
          />
          <CustomSelectField
            label="Target Audience"
            name="target_audience"
            htmlFor="rewrite_audience"
            control={persisted.form.control}
            options={audienceOptions}
            disabled={tool.isPending}
            error={errors.target_audience?.message}
            placeholder="Choose an audience"
            customPlaceholder="Who should find this funny?"
          />
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel="Rewrite joke"
            submitPendingLabel="Sharpening your joke…"
          />
        </form>
      }
      result={
        result ? (
          <Card>
            <CardContent className="space-y-4 p-5">
              <div className="rounded-lg bg-primary/5 p-4">
                <p className="text-sm font-medium">Rewritten joke</p>
                <MarkdownContent content={result.rewritten_joke} className="mt-1 text-sm" enableMath={false} />
              </div>
              <div className="grid gap-3 text-sm sm:grid-cols-2">
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-xs text-muted-foreground">Setup</p>
                  <MarkdownContent content={result.setup} className="mt-1 text-sm" enableMath={false} />
                </div>
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-xs text-muted-foreground">Punchline</p>
                  <MarkdownContent content={result.punchline} className="mt-1 text-sm" enableMath={false} />
                </div>
              </div>
              <div>
                <p className="mb-1 text-sm font-medium">Changes made</p>
                <ul className="list-inside list-disc space-y-0.5 text-sm text-muted-foreground">
                  {result.changes_made.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg border border-primary/20 bg-primary/5 p-3">
                <MarkdownContent content={result.performance_notes} className="text-sm" enableMath={false} />
              </div>
              <AiLabel />
              <ResultActions
                getText={() => result.rewritten_joke}
                filename="rewritten-joke"
                onRegenerate={regenerate}
                disabled={tool.isPending}
              />
              <div className="flex flex-wrap items-center gap-2 border-t pt-4">
                <SaveJokeButton
                  key={result.rewritten_joke}
                  input={{
                    source: "rewrite",
                    setup: result.setup,
                    punchline: result.punchline,
                    joke: result.rewritten_joke,
                  }}
                />
                <Button
                  type="button"
                  variant="ghost"
                  className="h-11 gap-1.5 sm:h-8"
                  onClick={() => onSendTo("evaluate", result.rewritten_joke)}
                >
                  Score this version
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <EmptyResult
            icon={PenTool}
            title="No rewrite yet"
            description="Paste a joke and pick a goal to sharpen it."
          />
        )
      }
    />
  );
}
