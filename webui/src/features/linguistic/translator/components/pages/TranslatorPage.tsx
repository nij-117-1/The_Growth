/**
 * Translator tool page: a form persisted on the device, wired to the translator Server Action,
 * with the current result and a list of past translations.
 */
"use client";

import { useState } from "react";
import { ArrowRightLeft } from "lucide-react";
import { useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useResultHistory } from "@/features/learning/explainer/hooks/useResultHistory";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { ResultHistory } from "@/features/learning/explainer/components/ResultHistory";
import { SelectField, TextareaField } from "@/features/learning/explainer/components/fields";
import {
  ToolLanguagePair,
  useToolLanguagePair,
} from "@/features/linguistic/language-profiles/components/ToolLanguagePair";
import { RANDOM_CHOICE } from "@/lib/random-choice";
import {
  TEXT_MAX,
  TranslationFormSchema,
  TranslationResponseSchema,
  type TranslationFormValues,
  type TranslationResponse,
} from "../../types";
import { translatorProcessAction } from "../../actions/process";
import { directionLanguages, requestKey } from "../../lib/direction";
import { examplesFor } from "../../lib/examples";
import { toneOptions } from "../../lib/options";
import { DirectionBar } from "../DirectionBar";
import { TranslationResult } from "../results/TranslationResult";

const STORAGE_KEY = "linguistic.translator.process.v1";
const HISTORY_KEY = "linguistic.translator.history.v1";

const DEFAULTS: TranslationFormValues = {
  text_to_translate: "",
  direction: "to_target",
  source_language: "English",
  target_language: "Japanese",
  tone: RANDOM_CHOICE,
  reference_material: "",
  custom_instructions: "",
};

async function translate(input: TranslationFormValues): Promise<TranslationResponse> {
  const response = await translatorProcessAction(input);
  if (!response.ok) throw new Error(response.error);
  const { data } = response;
  return { ...data, request_key: requestKey(input, data.source_language, data.target_language) };
}

export function TranslatorPage() {
  // Bumped when a saved entry is reopened, so phones move to the result page.
  const [openedKey, setOpenedKey] = useState(0);
  const persisted = usePersistedForm<TranslationFormValues, TranslationResponse>({
    schema: TranslationFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const history = useResultHistory<TranslationFormValues, TranslationResponse>({
    storageKey: HISTORY_KEY,
    formSchema: TranslationFormSchema,
  });
  const tool = useToolRequest<TranslationFormValues, TranslationResponse>({
    run: translate,
    onSuccess: (response, input) => {
      persisted.setResult(response);
      history.add(input.text_to_translate, input, response);
    },
  });
  const pair = useToolLanguagePair();
  const { form } = persisted;
  const watched = useWatch({ control: form.control }) as TranslationFormValues;
  const { from, to } = directionLanguages(watched.direction ?? "to_target", pair);

  const submit = form.handleSubmit((values) => {
    if (pair.chosen && !tool.isPending) tool.execute(values);
  });

  // Saved results are checked on the way in, so an old or damaged one cannot break the page.
  const parsed = TranslationResponseSchema.safeParse(persisted.result);
  const result = parsed.success ? parsed.data : null;
  const stale = Boolean(result?.request_key) && result?.request_key !== requestKey(watched, from, to);

  const errors = form.formState.errors;
  const text = watched.text_to_translate ?? "";
  const examples = text ? [] : examplesFor(from);

  function openEntry(id: string) {
    const entry = history.entries.find((item) => item.id === id);
    if (!entry) return;
    form.reset(entry.form, { keepDefaultValues: true });
    persisted.setResult(entry.result);
    setOpenedKey((key) => key + 1);
    tool.reset();
    window.scrollTo({ top: 0 });
  }

  return (
    <ExplainerPageShell
      showResultKey={openedKey}
      title="Translator"
      description="Say it naturally in your other language: get a translation you can hear, the phrases worth learning, and why it reads that way."
      busy={tool.isPending}
      busyLabel={`Translating into ${to}…`}
      onStop={tool.cancel}
      hasResult={Boolean(result)}
      resultLabel="View translation"
      backLabel="Edit text"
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
        />
      }
      form={
        <form onSubmit={submit} className="space-y-4" noValidate>
          {pair.chosen ? (
            <DirectionBar
              from={from}
              to={to}
              disabled={tool.isPending}
              onSwap={() =>
                form.setValue("direction", watched.direction === "to_native" ? "to_target" : "to_native", {
                  shouldDirty: true,
                })
              }
            />
          ) : (
            <ToolLanguagePair />
          )}
          <TextareaField
            label={`Text in ${from}`}
            htmlFor="text_to_translate"
            dir="auto"
            className="max-md:min-h-36"
            placeholder={`Type or paste ${from} text…`}
            hint={`${text.length.toLocaleString("en-US")} / ${TEXT_MAX.toLocaleString("en-US")} characters`}
            disabled={tool.isPending}
            {...form.register("text_to_translate")}
            error={errors.text_to_translate?.message}
          />
          {examples.length > 0 && (
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Try an example</p>
              <div className="flex flex-wrap gap-2 max-md:-m-1 max-md:flex-nowrap max-md:overflow-x-auto max-md:p-1 max-md:[scrollbar-width:none]">
                {examples.map((example) => (
                  <Button
                    key={example}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-auto min-h-11 whitespace-normal text-left font-normal sm:min-h-8 max-md:max-w-[75%] max-md:py-2 sm:max-md:min-h-11"
                    disabled={tool.isPending}
                    onClick={() =>
                      form.setValue("text_to_translate", example, { shouldDirty: true, shouldValidate: true })
                    }
                  >
                    {example}
                  </Button>
                ))}
              </div>
            </div>
          )}
          <SelectField
            label="Tone"
            name="tone"
            htmlFor="tone"
            control={form.control}
            options={toneOptions}
            disabled={tool.isPending}
            error={errors.tone?.message}
          />
          <OptionalFields label="More options (glossary, instructions)">
            <TextareaField
              label="Glossary or context (optional)"
              htmlFor="reference_material"
              dir="auto"
              placeholder="e.g. 'sprint' stays in English; this is a message to my manager"
              hint="Up to 4,000 characters."
              disabled={tool.isPending}
              {...form.register("reference_material")}
              error={errors.reference_material?.message}
            />
            <TextareaField
              label="Instructions (optional)"
              htmlFor="custom_instructions"
              dir="auto"
              placeholder="e.g. avoid gendered pronouns"
              hint="Up to 1,000 characters."
              disabled={tool.isPending}
              {...form.register("custom_instructions")}
              error={errors.custom_instructions?.message}
            />
          </OptionalFields>
          <FormActions
            isPending={tool.isPending}
            disabled={!pair.chosen}
            error={tool.error}
            submitLabel="Translate"
            submitPendingLabel="Translating…"
            note="Your text, languages, tone, glossary, and instructions are sent to an AI model."
          />
        </form>
      }
      history={
        <ResultHistory
          entries={history.entries}
          onOpen={openEntry}
          onClear={history.clear}
          disabled={tool.isPending}
        />
      }
      result={
        result ? (
          <div className="space-y-3">
            {stale && !tool.isPending && (
              <p role="status" className="rounded-lg border border-border bg-muted p-3 text-sm">
                The text or settings changed since this translation. Translate again to update it.
              </p>
            )}
            <TranslationResult
              key={`${result.request_key}${result.translated_text}`}
              result={result}
              studyLanguage={pair.targetLanguage}
              onRegenerate={() => void submit()}
              disabled={tool.isPending || !pair.chosen}
            />
          </div>
        ) : (
          <EmptyResult
            icon={ArrowRightLeft}
            title="Your translation appears here"
            description="Write a sentence you want to say, or swap direction to understand one you received. You can listen to it, learn its key phrases, and hide the answer to test yourself."
          />
        )
      }
    />
  );
}
