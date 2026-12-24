// src/features/practice/joke-coach/components/modes/GenerateMode.tsx
/**
 * Generate mode: craft an original joke from a topic, style, and audience. Choices default to
 * Random so the model picks what fits.
 */
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ArrowRight, Laugh } from "lucide-react";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { CustomSelectField } from "@/features/practice/components/fields/CustomSelectField";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { generateJokeAction } from "../../actions";
import {
  GenerateJokeFormSchema,
  type GenerateJokeFormValues,
  type GenerateJokeResponse,
  type JokeMode,
} from "../../types";
import { audienceOptions, jokeStyleOptions, jokeTopicOptions } from "../../lib/options";
import { AiLabel } from "../AiNotice";
import { SaveJokeButton } from "../SaveJokeButton";
import { ModeLayout } from "../ModeLayout";
import { humanize } from "../../lib/labels";

const STORAGE_KEY = "practice.joke-coach.generate.v1";

const DEFAULTS: GenerateJokeFormValues = {
  topic: "random",
  joke_style: "random",
  audience: "random",
};

interface GenerateModeProps {
  onSendTo: (to: JokeMode, joke: string) => void;
}

export function GenerateMode({ onSendTo }: GenerateModeProps) {
  const persisted = usePersistedForm<GenerateJokeFormValues, GenerateJokeResponse>({
    schema: GenerateJokeFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const tool = useToolRequest<GenerateJokeFormValues, GenerateJokeResponse>({
    run: generateJokeAction,
    onSuccess: persisted.setResult,
  });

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
      announce={tool.data ? "Joke ready." : ""}
      resultVersion={tool.data}
      form={
        <form onSubmit={persisted.form.handleSubmit(tool.execute)} className="space-y-4">
          <CustomSelectField
            label="Topic"
            name="topic"
            htmlFor="joke_topic"
            control={persisted.form.control}
            options={jokeTopicOptions}
            disabled={tool.isPending}
            error={errors.topic?.message}
            placeholder="Choose a topic"
            customPlaceholder="e.g. parking tickets, retro video games"
          />
          <CustomSelectField
            label="Joke Style"
            name="joke_style"
            htmlFor="joke_style"
            control={persisted.form.control}
            options={jokeStyleOptions}
            disabled={tool.isPending}
            error={errors.joke_style?.message}
            placeholder="Choose a style"
            customPlaceholder="e.g. knock-knock, roast, limerick"
          />
          <CustomSelectField
            label="Audience"
            name="audience"
            htmlFor="joke_audience"
            control={persisted.form.control}
            options={audienceOptions}
            disabled={tool.isPending}
            error={errors.audience?.message}
            placeholder="Choose an audience"
            customPlaceholder="e.g. hospital staff, book club"
          />
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel="Generate joke"
            submitPendingLabel="Writing your joke…"
          />
        </form>
      }
      result={
        result ? (
          <Card>
            <CardContent className="space-y-4 p-5">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Setup</p>
                <MarkdownContent content={result.setup} className="text-sm" enableMath={false} />
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Punchline</p>
                <MarkdownContent content={result.punchline} className="text-base font-medium" enableMath={false} />
              </div>
              <div className="rounded-lg bg-muted/50 p-4">
                <p className="text-sm font-medium">The joke</p>
                <MarkdownContent content={result.joke} className="mt-1 text-sm" enableMath={false} />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary">{humanize(result.humor_type)}</Badge>
                <Badge variant="outline">Delivery difficulty: {result.difficulty_rating}/5</Badge>
              </div>
              <AiLabel />
              <ResultActions
                getText={() => result.joke}
                filename={`joke-${result.humor_type}`}
                onRegenerate={regenerate}
                disabled={tool.isPending}
              />
              <div className="flex flex-wrap items-center gap-2 border-t pt-4">
                <SaveJokeButton
                  key={result.joke}
                  input={{
                    source: "generate",
                    setup: result.setup,
                    punchline: result.punchline,
                    joke: result.joke,
                  }}
                />
                <Button
                  type="button"
                  variant="ghost"
                  className="h-11 gap-1.5 sm:h-8"
                  onClick={() => onSendTo("evaluate", result.joke)}
                >
                  Check this joke
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <EmptyResult
            icon={Laugh}
            title="No joke yet"
            description="Pick a topic such as cats or coffee, and the coach will write an original joke for it."
          />
        )
      }
    />
  );
}
