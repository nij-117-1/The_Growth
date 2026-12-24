// src/features/linguistic/word-of-the-day/components/pages/WordOfTheDayPage.tsx
/**
 * Word of the Day tool page: one button for today's word, optional choices behind a
 * disclosure, and past words to recall.
 */
"use client";

import { useCallback, useSyncExternalStore, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays } from "lucide-react";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { SelectField, TextareaField } from "@/features/learning/explainer/components/fields";
import { CustomSelectField } from "@/features/practice/components/fields/CustomSelectField";
import { ToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";
import { useLanguagePair } from "@/features/linguistic/language-profiles/components/LanguagePairProvider";
import { RANDOM_CHOICE } from "@/lib/random-choice";
import { WotdFormSchema, type WotdFormValues, type WotdResponse } from "../../types";
import { wotdGenerateAction } from "../../actions/generate";
import { WordOfTheDayResult } from "../results/WordOfTheDayResult";
import { PastWords } from "../results/PastWords";
import { proficiencyOptions, themeOptions } from "../../lib/options";
import { localDateString } from "../../lib/format";

const STORAGE_KEY = "linguistic.word-of-the-day.generate.v1";
const BUSY_LABEL = "Choosing today's word…";

const DEFAULTS: WotdFormValues = {
  target_language: "Japanese",
  native_language: "English",
  proficiency: RANDOM_CHOICE,
  theme: RANDOM_CHOICE,
  custom_instructions: "",
};

async function requestWord(values: WotdFormValues): Promise<WotdResponse> {
  const result = await wotdGenerateAction(values);
  if (!result.ok) throw new Error(result.error);
  return result.data;
}

/** The learner's date, null during server rendering. Rechecked when the tab gets focus again. */
function subscribeToDay(onChange: () => void) {
  window.addEventListener("focus", onChange);
  return () => window.removeEventListener("focus", onChange);
}
const readDay = () => localDateString(new Date());
const readServerDay = () => null;

export function WordOfTheDayPage({ pastWords }: { pastWords: WotdResponse[] }) {
  // Bumped when a saved entry is reopened, so phones move to the result page.
  const [openedKey, setOpenedKey] = useState(0);
  const router = useRouter();
  const { chosen, profile } = useLanguagePair();
  const today = useSyncExternalStore(subscribeToDay, readDay, readServerDay);
  const persisted = usePersistedForm<WotdFormValues, WotdResponse>({
    schema: WotdFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const { setResult } = persisted;
  // A new word is stored on the server, so reload the past words too.
  const onSuccess = useCallback(
    (word: WotdResponse) => {
      setResult(word);
      router.refresh();
    },
    [setResult, router]
  );
  const tool = useToolRequest<WotdFormValues, WotdResponse>({ run: requestWord, onSuccess });

  const errors = persisted.form.formState.errors;
  // persisted.result is the source of truth: it also holds a reopened past word.
  const result = persisted.result;
  const olderDay = Boolean(result?.date && today && result.date !== today);
  const otherPair = Boolean(result?.target_language && chosen && result.target_language !== profile.targetLanguage);

  const submit = persisted.form.handleSubmit((values) =>
    // Send the learner's own date so "today" matches their calendar, not the server's.
    tool.execute({ ...values, today: localDateString(new Date()) })
  );

  return (
    <ExplainerPageShell
      showResultKey={openedKey}
      title="Word of the Day"
      description="Learn one word a day in your target language: hear it, understand it, use it in a sentence, and recall it later."
      hasResult={Boolean(result) || pastWords.length > 0}
      resultLabel={result ? "View word" : "View past words"}
      backLabel="Back to choices"
      busy={tool.isPending}
      busyLabel={BUSY_LABEL}
      onStop={tool.cancel}
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={persisted.resetDraft}
          onClear={persisted.clearDraft}
          disabled={tool.isPending}
        />
      }
      form={
        <form onSubmit={submit} className="space-y-4 lg:mb-0">
          <ToolLanguagePair />
          <OptionalFields label="Choose a style or theme (optional)">
            <SelectField
              label="Word style"
              name="proficiency"
              htmlFor="proficiency"
              control={persisted.form.control}
              options={proficiencyOptions}
              disabled={tool.isPending}
              error={errors.proficiency?.message}
            />
            <CustomSelectField
              label="Theme"
              name="theme"
              htmlFor="theme"
              control={persisted.form.control}
              options={themeOptions}
              disabled={tool.isPending}
              error={errors.theme?.message}
              customPlaceholder="e.g. Ocean"
            />
            <TextareaField
              label="Special request"
              htmlFor="custom_instructions"
              placeholder="e.g. only words with no direct English translation"
              maxLength={1000}
              disabled={tool.isPending}
              {...persisted.form.register("custom_instructions")}
              error={errors.custom_instructions?.message}
            />
          </OptionalFields>
          <p className="text-xs text-muted-foreground">
            AI-generated. The model receives your language pair, today&apos;s date, your past words
            (to avoid repeats) and these choices. Same choices, same word until tomorrow.
          </p>
          <FormActions
            isPending={tool.isPending}
            disabled={!chosen}
            error={tool.error}
            submitLabel="Show today's word"
            submitPendingLabel={BUSY_LABEL}
          />
        </form>
      }
      history={
        // Below lg the empty result page cannot be opened on a first visit, so show the example here.
        !result && pastWords.length === 0 ? (
          <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground lg:hidden">
            For example, Japanese <span lang="ja">木漏れ日</span> (komorebi): sunlight filtering through leaves.
          </p>
        ) : null
      }
      result={
        <div className="space-y-4">
          {result && (olderDay || otherPair) && (
            <p role="status" className="rounded-lg border bg-muted p-3 text-sm">
              {olderDay ? `This word is from ${result.date}.` : `This is a ${result.target_language} word.`}{" "}
              Press &ldquo;Show today&apos;s word&rdquo; for a current one.
            </p>
          )}
          {result ? (
            <WordOfTheDayResult result={result} />
          ) : (
            <EmptyResult
              icon={CalendarDays}
              title="No word yet"
              description="Press “Show today's word”. You get its meaning, how to say it and an example, then try it in your own sentence. For example, Japanese 木漏れ日 (komorebi): sunlight filtering through leaves."
            />
          )}
          <PastWords
            words={pastWords}
            current={result}
            disabled={tool.isPending}
            onOpen={(word) => {
              tool.reset();
              setResult(word);
              setOpenedKey((key) => key + 1);
              window.scrollTo({ top: 0 });
            }}
          />
        </div>
      }
    />
  );
}
