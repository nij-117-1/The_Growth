// src/features/linguistic/word-of-the-day/components/pages/WordOfTheDayPage.tsx
/**
 * Word of the Day tool page. Prefilled, localStorage-persisted form wired to
 * the wotd generate Server Action with full loading/error UX.
 */
"use client";

import type { z } from "zod";
import { CalendarDays } from "lucide-react";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import {
  SelectField,
  TextareaField,
} from "@/features/learning/explainer/components/fields";
import { WotdFormSchema, type WotdResponse } from "../../types";
import { wotdGenerateAction } from "../../actions/generate";
import { WordOfTheDayResult } from "../results/WordOfTheDayResult";
import { proficiencyOptions, themeOptions } from "../../lib/options";
import { localDateString } from "../../lib/format";
import { CustomSelectField } from "@/features/practice/components/fields/CustomSelectField";
import { RANDOM_CHOICE } from "@/lib/random-choice";
import { ToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";

type WotdFormValues = z.infer<typeof WotdFormSchema>;

const STORAGE_KEY = "linguistic.word-of-the-day.generate.v1";

const DEFAULTS: WotdFormValues = {
  target_language: "Japanese",
  native_language: "English",
  proficiency: RANDOM_CHOICE,
  theme: RANDOM_CHOICE,
  custom_instructions: "",
};

export function WordOfTheDayPage() {
  const persisted = usePersistedForm<WotdFormValues, WotdResponse>({
    schema: WotdFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const tool = useToolRequest<WotdFormValues, WotdResponse>({
    run: wotdGenerateAction,
    onSuccess: persisted.setResult,
  });

  const errors = persisted.form.formState.errors;
  const result = tool.data ?? persisted.result;

  return (
    <ExplainerPageShell
      title="Word of the Day"
      description="Discover a rich word from a target language with pronunciation, morphology, history, and a usage sentence."
      hasResult={Boolean(result)}
      backLabel="Change settings"
      busy={tool.isPending}
      busyLabel="Choosing today's word. This can take a few seconds."
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={persisted.resetDraft}
          onClear={persisted.clearDraft}
          disabled={tool.isPending}
        />
      }
      form={
        <form
          onSubmit={persisted.form.handleSubmit((values) =>
            // Send the learner's own date so "today" matches their calendar, not the server's.
            tool.execute({ ...values, today: localDateString(new Date()) })
          )}
          className="space-y-4"
        >
          <ToolLanguagePair />
          <SelectField
            label="Word Type"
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
            hint="Random picks a theme for you. Choose Other / Custom to type your own."
            customPlaceholder="e.g. Ocean"
          />
          <OptionalFields label="More options (instructions)">
            <TextareaField
              label="Custom Instructions"
              htmlFor="custom_instructions"
              placeholder="Optional — e.g. untranslatable words only…"
              hint="Optional. Sent to the AI model with your other choices."
              disabled={tool.isPending}
              {...persisted.form.register("custom_instructions")}
              error={errors.custom_instructions?.message}
            />
          </OptionalFields>
          <p className="text-xs text-muted-foreground">
            The AI model receives your saved language pair, word type, theme, today&apos;s date
            and any instructions above. The word is AI-generated and is kept for the day, so the
            same choices return the same word until tomorrow.
          </p>
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel="Get Word of the Day"
            submitPendingLabel="Choosing today's word…"
          />
        </form>
      }
      result={
        result ? (
          <WordOfTheDayResult result={result} />
        ) : (
          <EmptyResult
            icon={CalendarDays}
            title="No word yet"
            description="Get one word a day in your target language, with how to say it, how it is built, its history, and a sentence to use it in. For example, Japanese 木漏れ日 (komorebi), the sunlight that filters through leaves."
          />
        )
      }
    />
  );
}
