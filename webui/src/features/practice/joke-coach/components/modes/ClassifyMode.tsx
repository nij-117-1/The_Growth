// src/features/practice/joke-coach/components/modes/ClassifyMode.tsx
/**
 * Classify mode: break down a joke's style, mechanism, structure, and difficulty.
 */
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ArrowRight, Tags } from "lucide-react";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { TextareaField } from "@/features/learning/explainer/components/fields";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { classifyJokeAction } from "../../actions";
import {
  ClassifyJokeFormSchema,
  type ClassifyJokeFormValues,
  type ClassifyJokeResponse,
  type JokeMode,
} from "../../types";
import { humanize } from "../../lib/labels";
import { AiLabel } from "../AiNotice";
import { ModeLayout } from "../ModeLayout";

const STORAGE_KEY = "practice.joke-coach.classify.v1";

const DEFAULTS: ClassifyJokeFormValues = {
  joke: "Why do programmers prefer dark mode? Because light attracts bugs.",
};

interface ClassifyModeProps {
  onSendTo: (to: JokeMode, joke: string) => void;
}

export function ClassifyMode({ onSendTo }: ClassifyModeProps) {
  const persisted = usePersistedForm<ClassifyJokeFormValues, ClassifyJokeResponse>({
    schema: ClassifyJokeFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const tool = useToolRequest<ClassifyJokeFormValues, ClassifyJokeResponse>({
    run: classifyJokeAction,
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
      announce={tool.data ? "Classification ready." : ""}
      resultVersion={tool.data}
      form={
        <form onSubmit={persisted.form.handleSubmit(tool.execute)} className="space-y-4">
          <TextareaField
            label="The Joke"
            htmlFor="classify_joke"
            placeholder="Paste a joke to analyze."
            disabled={tool.isPending}
            {...persisted.form.register("joke")}
            error={errors.joke?.message}
          />
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel="Classify joke"
            submitPendingLabel="Analyzing the humor…"
          />
        </form>
      }
      result={
        result ? (
          <Card>
            <CardContent className="space-y-4 p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge>{humanize(result.style)}</Badge>
                <Badge variant="secondary">{humanize(result.humor_mechanism)}</Badge>
                <Badge variant="outline">Practice: {humanize(result.practice_category)}</Badge>
              </div>
              <div>
                <p className="mb-1 text-sm text-muted-foreground">Structure</p>
                <MarkdownContent content={result.structure} className="text-sm font-medium" listen={false} enableMath={false} />
              </div>
              <div>
                <p className="mb-1.5 text-sm font-medium">Tags</p>
                <div className="flex flex-wrap gap-1.5">
                  {result.tags.map((tag) => (
                    <Badge key={tag} variant="outline">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-1 text-sm text-muted-foreground">Similar styles</p>
                <div className="flex flex-wrap gap-1.5">
                  {result.similar_joke_styles.map((style) => (
                    <Badge key={style} variant="secondary">
                      {humanize(style)}
                    </Badge>
                  ))}
                </div>
              </div>
              <AiLabel />
              <ResultActions
                getText={() =>
                  [
                    `Style: ${result.style}`,
                    `Humor mechanism: ${result.humor_mechanism}`,
                    `Practice level: ${result.practice_category}`,
                    `Structure: ${result.structure}`,
                    `Tags: ${result.tags.join(", ")}`,
                    `Similar styles: ${result.similar_joke_styles.join(", ")}`,
                  ].join("\n")
                }
                filename="joke-classification"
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
            icon={Tags}
            title="No classification yet"
            description="Paste a joke to see how its humor works."
          />
        )
      }
    />
  );
}
