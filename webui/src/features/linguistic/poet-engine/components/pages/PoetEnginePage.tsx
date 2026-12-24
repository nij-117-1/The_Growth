/**
 * Poet Engine: type one word, get its meaning, a short poem, and the story behind it. The draft
 * and the last 20 results are kept in the browser.
 */
"use client";

import { useMemo, useState } from "react";
import { Feather } from "lucide-react";
import { useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useIsPhone } from "@/features/learning/tutor-chat/hooks/usePhoneViewport";
import { useResultHistory } from "@/features/learning/explainer/hooks/useResultHistory";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { ResultHistory } from "@/features/learning/explainer/components/ResultHistory";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { InputField, SelectField, TextareaField } from "@/features/learning/explainer/components/fields";
import { ToolLanguagePair, useToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";
import { RANDOM_CHOICE } from "@/lib/random-choice";
import {
  ConceptFormSchema,
  ConceptOutcomeSchema,
  INSTRUCTION_MAX,
  MOOD_MAX,
  WORD_MAX,
  poeticStyles,
  type ConceptFormValues,
  type ConceptOutcome,
} from "../../types";
import { poetExplainAction } from "../../actions/explain";
import { exampleWords, poeticStyleOptions } from "../../lib/options";
import { outcomeToMarkdown } from "../../lib/text";
import { PoetEngineResult } from "../results/PoetEngineResult";

const STORAGE_KEY = "linguistic.poet-engine.explain.v1";
const HISTORY_KEY = "linguistic.poet-engine.explain.history.v1";

const DEFAULTS: ConceptFormValues = {
  target_language: "",
  native_language: "",
  concept_word: "",
  poetic_style: RANDOM_CHOICE,
  user_mood: "",
  user_custom_instruction: "",
};

/** Keeps the request with the result. Module scope, so its identity is stable. */
async function runExplain(values: ConceptFormValues): Promise<ConceptOutcome> {
  const response = await poetExplainAction(values);
  if (!response.ok) throw new Error(response.error);
  return { ...response.data, request: values };
}

const EDITABLE = ["concept_word", "poetic_style", "user_mood", "user_custom_instruction"] as const;

export function PoetEnginePage() {
  const isPhone = useIsPhone();
  // Bumped when a saved entry is reopened, so phones move to the result page.
  const [openedKey, setOpenedKey] = useState(0);
  const persisted = usePersistedForm<ConceptFormValues, ConceptOutcome>({
    schema: ConceptFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const history = useResultHistory<ConceptFormValues, ConceptOutcome>({
    storageKey: HISTORY_KEY,
    formSchema: ConceptFormSchema,
  });
  const tool = useToolRequest<ConceptFormValues, ConceptOutcome>({
    run: runExplain,
    onSuccess: (next, input) => {
      persisted.setResult(next);
      history.add(next.word || input.concept_word, input, next);
    },
  });
  const pair = useToolLanguagePair();

  const { form } = persisted;
  const errors = form.formState.errors;
  const values = useWatch({ control: form.control });
  // Stored data is checked before use, so a damaged draft cannot break the page.
  const result = useMemo(() => {
    const parsed = ConceptOutcomeSchema.safeParse(persisted.result);
    return parsed.success && (parsed.data.original_poetry || parsed.data.etymological_soul)
      ? parsed.data
      : null;
  }, [persisted.result]);

  const submit = form.handleSubmit(tool.execute);
  const request = result?.request;
  const stale =
    result !== null &&
    ((request !== undefined &&
      EDITABLE.some((key) => request[key].trim() !== (values[key] ?? "").trim())) ||
      (result.target_language !== "" &&
        (result.target_language !== pair.targetLanguage || result.native_language !== pair.nativeLanguage)));
  const fallbackWord = request?.concept_word ?? values.concept_word?.trim() ?? "";

  /** The same word as the shown result, written in another poem form. */
  function tryStyle(style: (typeof poeticStyles)[number]) {
    if (!result) return;
    const next: ConceptFormValues = {
      ...(request ?? form.getValues()),
      poetic_style: style,
    };
    form.reset(next, { keepDefaultValues: true });
    void submit();
  }

  function openFromHistory(id: string) {
    const entry = history.entries.find((item) => item.id === id);
    if (!entry) return;
    tool.reset();
    form.reset(entry.form, { keepDefaultValues: true });
    persisted.setResult(entry.result);
    setOpenedKey((key) => key + 1);
  }

  return (
    <ExplainerPageShell
      showResultKey={openedKey}
      title="Poet Engine"
      description="Get the feel of a word a dictionary cannot give you: its meaning, a short poem that uses it, and where it comes from."
      busy={tool.isPending}
      busyLabel="Writing your poem…"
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
          <div className="space-y-2">
            <InputField
              className="h-11 md:h-11 lg:h-9"
              label="Word"
              htmlFor="concept_word"
              dir="auto"
              autoComplete="off"
              enterKeyHint="go"
              maxLength={WORD_MAX}
              voice
              placeholder="A word or an idea"
              hint={
                pair.chosen
                  ? `Type it in ${pair.targetLanguage} or ${pair.nativeLanguage}.`
                  : "Choose a language pair first."
              }
              disabled={tool.isPending}
              {...form.register("concept_word")}
              error={errors.concept_word?.message}
            />
            {pair.chosen && !values.concept_word && (
              <div role="group" aria-label="Example words" className="flex flex-wrap items-center gap-2">
                <span className="text-sm text-muted-foreground sm:text-xs">Try:</span>
                {exampleWords(pair.targetLanguage).map((word) => (
                  <Button
                    key={word}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-11 sm:h-8 sm:max-md:h-11"
                    disabled={tool.isPending}
                    onClick={() => form.setValue("concept_word", word, { shouldDirty: true, shouldValidate: true })}
                  >
                    <span dir="auto">{word}</span>
                  </Button>
                ))}
              </div>
            )}
          </div>
          <SelectField
            label="Poem form"
            name="poetic_style"
            htmlFor="poetic_style"
            control={form.control}
            options={poeticStyleOptions}
            disabled={tool.isPending}
            error={errors.poetic_style?.message}
          />
          <OptionalFields label="More options (mood, instructions)">
            <InputField
              className="h-11 md:h-11 lg:h-9"
              label="Mood (optional)"
              htmlFor="user_mood"
              placeholder="e.g. joyful, wistful"
              maxLength={MOOD_MAX}
              disabled={tool.isPending}
              {...form.register("user_mood")}
              error={errors.user_mood?.message}
            />
            <TextareaField
              label="Instructions (optional)"
              htmlFor="user_custom_instruction"
              placeholder="e.g. nature images, very simple words"
              dir="auto"
              maxLength={INSTRUCTION_MAX}
              disabled={tool.isPending}
              {...form.register("user_custom_instruction")}
              error={errors.user_custom_instruction?.message}
            />
          </OptionalFields>
          <FormActions
            isPending={tool.isPending}
            disabled={!pair.chosen}
            error={tool.error}
            submitLabel="Explore word"
            submitPendingLabel="Writing…"
            note="Your word, settings, language pair, and active master subject if set are sent to an AI model."
          />
        </form>
      }
      history={
        <ResultHistory
          entries={history.entries}
          onOpen={openFromHistory}
          onClear={history.clear}
          disabled={tool.isPending}
        />
      }
      result={
        result ? (
          <div className="space-y-4">
            {stale && !tool.isPending && (
              <p role="status" className="rounded-lg border border-border bg-muted/50 p-3 text-sm text-muted-foreground">
                Your word, settings or language pair changed. This result is from before; press Explore word to update it.
              </p>
            )}
            {/* Phones read the result first, then act on it. The order is changed in the DOM, so
                focus and screen readers follow what is on screen. */}
            {(() => {
              const actions = (
                <ResultActions
                  key="actions"
                  getText={() => outcomeToMarkdown(result, fallbackWord)}
                  filename="poet-engine"
                  onRegenerate={() => void submit()}
                  disabled={tool.isPending}
                  regenerateDisabled={tool.isPending || !pair.chosen}
                />
              );
              const body = <PoetEngineResult key="result" result={result} fallbackWord={fallbackWord} />;
              return isPhone ? [body, actions] : [actions, body];
            })()}
            <div role="group" aria-label="Same word, another poem form" className="flex flex-wrap items-center gap-2 max-md:grid max-md:grid-cols-2">
              <span className="text-sm text-muted-foreground max-md:col-span-full">Same word as:</span>
              {poeticStyles
                .filter((style) => style !== result.poetic_style)
                .map((style) => (
                  <Button
                    key={style}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-11 sm:h-8 sm:max-md:h-11"
                    disabled={tool.isPending || !pair.chosen}
                    onClick={() => tryStyle(style)}
                  >
                    {poeticStyleOptions.find((option) => option.value === style)?.label ?? style}
                  </Button>
                ))}
            </div>
          </div>
        ) : (
          <EmptyResult
            icon={Feather}
            title="Your word will appear here"
            description="Type one word. You get its plain meaning, how to say it, a short poem to read and hear, the translation, and the story behind it."
          />
        )
      }
    />
  );
}
