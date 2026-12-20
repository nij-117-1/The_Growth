// src/features/linguistic/translator/components/pages/TranslatorPage.tsx
/**
 * Translator tool page. Prefilled, localStorage-persisted form wired to the
 * translator process Server Action with full loading/error UX.
 */
"use client";

import type { z } from "zod";
import { ArrowRightLeft } from "lucide-react";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import {
  SelectField,
  TextareaField,
} from "@/features/learning/explainer/components/fields";
import { TranslationFormSchema, type TranslationResponse } from "../../types";
import { translatorProcessAction } from "../../actions/process";
import { TranslationResult } from "../results/TranslationResult";
import { toneOptions } from "../../lib/options";
import { translationMarkdown } from "../../lib/format";
import { RANDOM_CHOICE } from "@/lib/random-choice";
import {
  ToolLanguagePair,
  useToolLanguagePair,
} from "@/features/linguistic/language-profiles/components/ToolLanguagePair";

type TranslationFormValues = z.infer<typeof TranslationFormSchema>;

const STORAGE_KEY = "linguistic.translator.process.v1";

const DEFAULTS: TranslationFormValues = {
  text_to_translate: "The early bird catches the worm.",
  source_language: "English",
  target_language: "Japanese",
  tone: RANDOM_CHOICE,
  reference_material: "",
  custom_instructions: "",
};

export function TranslatorPage() {
  const persisted = usePersistedForm<TranslationFormValues, TranslationResponse>({
    schema: TranslationFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const tool = useToolRequest<TranslationFormValues, TranslationResponse>({
    run: translatorProcessAction,
    onSuccess: persisted.setResult,
  });
  const pair = useToolLanguagePair();

  const errors = persisted.form.formState.errors;
  const result = tool.data ?? persisted.result;

  return (
    <ExplainerPageShell
      title="Translator"
      description="Translate with context: choose a tone, add reference material, and get a reasoned translation with cultural notes."
      busy={tool.isPending}
      busyLabel={`Translating into ${pair.targetLanguage}…`}
      hasResult={Boolean(result)}
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={persisted.resetDraft}
          onClear={persisted.clearDraft}
          disabled={tool.isPending}
        />
      }
      form={
        <form onSubmit={persisted.form.handleSubmit(tool.execute)} className="space-y-4">
          <TextareaField
            label="Text to Translate"
            htmlFor="text_to_translate"
            placeholder="Paste the text you want to translate…"
            hint="Up to 10,000 characters."
            disabled={tool.isPending}
            {...persisted.form.register("text_to_translate")}
            error={errors.text_to_translate?.message}
          />
          <ToolLanguagePair />
          <SelectField
            label="Tone"
            name="tone"
            htmlFor="tone"
            control={persisted.form.control}
            options={toneOptions}
            disabled={tool.isPending}
            hint="Sets the register of the translation. Random lets the model choose."
            error={errors.tone?.message}
          />
          <OptionalFields label="More options (reference, instructions)">
            <TextareaField
              label="Reference Material"
              htmlFor="reference_material"
              placeholder="Optional — glossary or context snippets for consistency…"
              hint="Optional. Up to 4,000 characters."
              disabled={tool.isPending}
              {...persisted.form.register("reference_material")}
              error={errors.reference_material?.message}
            />
            <TextareaField
              label="Custom Instructions"
              htmlFor="custom_instructions"
              placeholder="Optional — e.g. avoid gendered pronouns…"
              hint="Optional. Up to 1,000 characters."
              disabled={tool.isPending}
              {...persisted.form.register("custom_instructions")}
              error={errors.custom_instructions?.message}
            />
          </OptionalFields>
          <p className="text-sm text-muted-foreground sm:text-xs">
            AI-generated. Your text, language pair, tone, reference material, and instructions are sent to an AI model.
          </p>
          <FormActions
            isPending={tool.isPending}
            disabled={!pair.chosen}
            error={tool.error}
            submitLabel="Translate"
            submitPendingLabel="Translating with context…"
          />
        </form>
      }
      result={
        <div className="space-y-4">
          {/* Announces a finished run once; the shell's status line covers the pending state. */}
          <p role="status" aria-live="polite" className="sr-only">
            {tool.data ? "Translation ready" : ""}
          </p>
          {result ? (
            <>
              <ResultActions
                getText={() => translationMarkdown(result)}
                filename={`translation-${pair.targetLanguage}`}
                onRegenerate={() => void persisted.form.handleSubmit(tool.execute)()}
                disabled={tool.isPending || !pair.chosen}
              />
              <TranslationResult result={result} />
            </>
          ) : (
            <EmptyResult
              icon={ArrowRightLeft}
              title="No translation yet"
              description="The form starts with a sample sentence. Generate it as-is, or paste your own text, to see a translation with cultural notes."
            />
          )}
        </div>
      }
    />
  );
}
