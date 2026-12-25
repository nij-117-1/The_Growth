/** Politeness: one thing said to a friend, a stranger and a manager, side by side. */
"use client";

import { useMemo } from "react";
import { Landmark } from "lucide-react";
import { useWatch } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { InputField, TextareaField } from "@/features/learning/explainer/components/fields";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ToolLanguagePair, useToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";
import { comparePolitenessAction } from "../actions/compare";
import { EXAMPLES, PolitenessFormSchema, PolitenessSchema, SAY_MAX, type PolitenessForm } from "../lib/politeness";
import { PolitenessResultView } from "./PolitenessResultView";

const DEFAULTS: PolitenessForm = { say: "", situation: "" };

const OutcomeSchema = PolitenessSchema.extend({ targetLanguage: z.string(), nativeLanguage: z.string(), request: PolitenessFormSchema });
type Outcome = z.infer<typeof OutcomeSchema>;

async function runCompare(values: PolitenessForm): Promise<Outcome> {
  const response = await comparePolitenessAction(values);
  if (!response.ok) throw new Error(response.error);
  return { ...response.data, request: values };
}

export function PolitenessPage() {
  const persisted = usePersistedForm<PolitenessForm, Outcome>({
    schema: PolitenessFormSchema as z.ZodType<PolitenessForm>,
    storageKey: "linguistic.politeness.v1",
    defaults: DEFAULTS,
  });
  const tool = useToolRequest<PolitenessForm, Outcome>({ run: runCompare, onSuccess: persisted.setResult });
  const pair = useToolLanguagePair();
  const { form } = persisted;
  const errors = form.formState.errors;
  const values = useWatch({ control: form.control });
  const result = useMemo(() => OutcomeSchema.safeParse(persisted.result).data ?? null, [persisted.result]);
  const stale =
    result !== null &&
    (result.request.say !== values.say?.trim() ||
      result.request.situation !== values.situation?.trim() ||
      result.targetLanguage !== pair.targetLanguage ||
      result.nativeLanguage !== pair.nativeLanguage);

  return (
    <ExplainerPageShell
      title="Politeness"
      description="Say one thing to a friend, a stranger and your manager, and see what changes."
      busy={tool.isPending}
      busyLabel="Writing three versions…"
      onStop={tool.cancel}
      hasResult={Boolean(result)}
      backLabel="Another sentence"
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
        <form onSubmit={form.handleSubmit(tool.execute)} className="space-y-4" noValidate>
          <ToolLanguagePair />
          <TextareaField
            label="What do you want to say?"
            htmlFor="say"
            dir="auto"
            maxLength={SAY_MAX}
            placeholder="In your language or the one you are learning"
            disabled={tool.isPending}
            {...form.register("say")}
            error={errors.say?.message}
          />
          {!values.say && (
            <div role="group" aria-label="Examples" className="flex flex-wrap gap-2">
              {EXAMPLES.map((example) => (
                <Button
                  key={example}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-11 md:h-8"
                  disabled={tool.isPending}
                  onClick={() => form.setValue("say", example, { shouldDirty: true, shouldValidate: true })}
                >
                  {example}
                </Button>
              ))}
            </div>
          )}
          <InputField
            className="h-11 lg:h-9"
            label="Situation (optional)"
            htmlFor="situation"
            dir="auto"
            maxLength={SAY_MAX}
            placeholder="e.g. at the office, on the phone"
            disabled={tool.isPending}
            {...form.register("situation")}
            error={errors.situation?.message}
          />
          <FormActions
            isPending={tool.isPending}
            disabled={!pair.chosen}
            error={tool.error}
            submitLabel="Compare versions"
            submitPendingLabel="Writing…"
            note="Your sentence, situation and language pair are sent to an AI model."
          />
        </form>
      }
      result={
        result ? (
          <div className="space-y-4">
            {stale && !tool.isPending && (
              <p role="status" className="rounded-lg border border-border bg-muted/50 p-3 text-sm text-muted-foreground">
                This result is from before your changes. Press Compare versions to update it.
              </p>
            )}
            <PolitenessResultView result={result} targetLanguage={result.targetLanguage} />
          </div>
        ) : (
          <EmptyResult
            icon={Landmark}
            title="Three versions will appear here"
            description="Try “Can you help me?”. You get what to say to a friend, a stranger and a manager, and when each would be rude."
          />
        )
      }
    />
  );
}
