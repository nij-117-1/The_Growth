/** Culture Guide: choose a place or occasion and see what to do, what to avoid, and why. */
"use client";

import { useMemo } from "react";
import { Globe2 } from "lucide-react";
import { useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { InputField } from "@/features/learning/explainer/components/fields";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ToolLanguagePair, useToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";
import { cultureGuideAction } from "../actions/guide";
import {
  CultureFormSchema,
  CultureOutcomeSchema,
  cultureToMarkdown,
  SUGGESTIONS,
  TOPIC_MAX,
  type CultureForm,
  type CultureOutcome,
} from "../lib/culture";
import { CultureResult } from "./CultureResult";

const DEFAULTS: CultureForm = { topic: "" };

async function run(input: CultureForm & { fresh: boolean }): Promise<CultureOutcome> {
  const response = await cultureGuideAction(input);
  if (!response.ok) throw new Error(response.error);
  return response.data;
}

export function CulturePage() {
  const persisted = usePersistedForm<CultureForm, CultureOutcome>({
    schema: CultureFormSchema,
    storageKey: "linguistic.culture.v1",
    defaults: DEFAULTS,
  });
  const tool = useToolRequest<CultureForm & { fresh: boolean }, CultureOutcome>({ run, onSuccess: persisted.setResult });
  const pair = useToolLanguagePair();
  const { form } = persisted;
  const topic = useWatch({ control: form.control, name: "topic" });
  const result = useMemo(() => {
    const parsed = CultureOutcomeSchema.safeParse(persisted.result);
    return parsed.success ? parsed.data : null;
  }, [persisted.result]);

  const submit = form.handleSubmit((values) => tool.execute({ ...values, fresh: false }));
  const disabled = tool.isPending || !pair.chosen;
  const stale = result && (result.target !== pair.targetLanguage || result.native !== pair.nativeLanguage);

  function pick(value: string) {
    form.setValue("topic", value, { shouldDirty: true });
    tool.execute({ topic: value, fresh: false });
  }

  return (
    <ExplainerPageShell
      title="Culture Guide"
      description="Before you go: what to do, what to avoid, why, and the phrases that help."
      busy={tool.isPending}
      busyLabel="Writing your guide…"
      onStop={tool.cancel}
      hasResult={Boolean(result)}
      backLabel="Another place"
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={() => {
            tool.reset();
            persisted.resetDraft();
          }}
          onClear={() => {
            tool.reset();
            persisted.clearDraft();
          }}
          disabled={tool.isPending}
          confirmReset
        />
      }
      form={
        <form onSubmit={submit} className="space-y-4" noValidate>
          <ToolLanguagePair />
          <InputField
            className="h-11 md:h-11 lg:h-9"
            label="Place or occasion"
            htmlFor="topic"
            dir="auto"
            maxLength={TOPIC_MAX}
            placeholder="e.g. Visiting someone's home"
            disabled={tool.isPending}
            {...form.register("topic")}
            error={form.formState.errors.topic?.message}
          />
          <div role="group" aria-label="Suggestions" className="flex flex-wrap gap-2">
            {SUGGESTIONS.map((value) => (
              <Button
                key={value}
                type="button"
                variant={topic === value ? "secondary" : "outline"}
                size="sm"
                className="h-11 md:h-8"
                aria-pressed={topic === value}
                disabled={disabled}
                onClick={() => pick(value)}
              >
                {value}
              </Button>
            ))}
          </div>
          <FormActions
            isPending={tool.isPending}
            disabled={!pair.chosen}
            error={tool.error}
            submitLabel="Show guide"
            submitPendingLabel="Writing…"
            note="The place or occasion, your language pair, level and goal are sent to an AI model."
          />
        </form>
      }
      result={
        result ? (
          <div className="space-y-3">
            {stale && !tool.isPending && (
              <p role="status" className="rounded-lg border border-border bg-muted/50 p-3 text-sm">
                Your language pair changed. This guide is for {result.target}.
              </p>
            )}
            <ResultActions
              getText={() => cultureToMarkdown(result)}
              filename="culture-guide"
              onRegenerate={() => tool.execute({ topic: result.topic, fresh: true })}
              disabled={tool.isPending}
              regenerateDisabled={disabled}
            />
            <CultureResult outcome={result} />
          </div>
        ) : (
          <EmptyResult
            icon={Globe2}
            title="Your guide will appear here"
            description="Pick a suggestion or type your own, such as “Eating together”. You get what to do, what to avoid, why, and phrases to say."
          />
        )
      }
    />
  );
}
