/** Word Family: type one word and see its root, related words, and look-alikes. */
"use client";

import { useMemo } from "react";
import { Network } from "lucide-react";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { InputField } from "@/features/learning/explainer/components/fields";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ToolLanguagePair, useToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";
import { wordFamilyAction } from "../actions/explore";
import {
  FamilyFormSchema,
  FamilyOutcomeSchema,
  familyToMarkdown,
  WORD_MAX,
  type FamilyForm,
  type FamilyOutcome,
} from "../lib/family";
import { FamilyResult } from "./FamilyResult";

const DEFAULTS: FamilyForm = { word: "" };

async function run(input: FamilyForm & { fresh: boolean }): Promise<FamilyOutcome> {
  const response = await wordFamilyAction(input);
  if (!response.ok) throw new Error(response.error);
  return response.data;
}

export function WordFamilyPage() {
  const persisted = usePersistedForm<FamilyForm, FamilyOutcome>({
    schema: FamilyFormSchema,
    storageKey: "linguistic.word-family.v1",
    defaults: DEFAULTS,
  });
  const tool = useToolRequest<FamilyForm & { fresh: boolean }, FamilyOutcome>({ run, onSuccess: persisted.setResult });
  const pair = useToolLanguagePair();
  const { form } = persisted;
  const result = useMemo(() => {
    const parsed = FamilyOutcomeSchema.safeParse(persisted.result);
    return parsed.success ? parsed.data : null;
  }, [persisted.result]);

  const submit = form.handleSubmit((values) => tool.execute({ ...values, fresh: false }));
  const disabled = tool.isPending || !pair.chosen;
  const stale = result && (result.target !== pair.targetLanguage || result.native !== pair.nativeLanguage);

  return (
    <ExplainerPageShell
      title="Word Family"
      description="Learn one root and unlock several words."
      busy={tool.isPending}
      busyLabel="Finding related words…"
      onStop={tool.cancel}
      hasResult={Boolean(result)}
      backLabel="Another word"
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
            label="Word"
            htmlFor="word"
            dir="auto"
            maxLength={WORD_MAX}
            placeholder="Target or native language"
            disabled={tool.isPending}
            {...form.register("word")}
            error={form.formState.errors.word?.message}
          />
          <FormActions
            isPending={tool.isPending}
            disabled={!pair.chosen}
            error={tool.error}
            submitLabel="Show family"
            submitPendingLabel="Searching…"
            note="Your word, language pair, level and goal are sent to an AI model."
          />
        </form>
      }
      result={
        result ? (
          <div className="space-y-3">
            {stale && !tool.isPending && (
              <p role="status" className="rounded-lg border border-border bg-muted/50 p-3 text-sm">
                Your language pair changed. This result is for {result.target}.
              </p>
            )}
            <ResultActions
              getText={() => familyToMarkdown(result)}
              filename="word-family"
              onRegenerate={() => tool.execute({ word: result.query, fresh: true })}
              disabled={tool.isPending}
              regenerateDisabled={disabled}
            />
            <FamilyResult outcome={result} />
          </div>
        ) : (
          <EmptyResult
            icon={Network}
            title="Your word family will appear here"
            description="Try a word such as “study” or “water”. You get its root, related words, and ones not to mix up."
          />
        )
      }
    />
  );
}
