// src/features/linguistic/idioms/components/pages/IdiomGeneratorPage.tsx
/**
 * Idioms tool page. Prefilled, localStorage-persisted form wired to the idiom
 * generate Server Action with full loading/error UX. Learners can hear an idiom,
 * save it (saved idioms are not repeated), try another, and practise using it.
 */
"use client";

import { useCallback, useMemo } from "react";
import type { z } from "zod";
import { MessageSquareQuote } from "lucide-react";
import { toast } from "sonner";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import {
  CustomSelectField,
  SelectField,
  TextareaField,
} from "@/features/learning/explainer/components/fields";
import { RANDOM_CHOICE } from "@/lib/random-choice";
import { ToolLanguagePair, useToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";
import { IdiomFormSchema, type IdiomResponse } from "../../types";
import { idiomGenerateAction } from "../../actions/generate";
import { IdiomResult } from "../results/IdiomResult";
import { IdiomActions } from "../results/IdiomActions";
import { SavedIdioms } from "../results/SavedIdioms";
import { IdiomPractice } from "../practice/IdiomPractice";
import { proficiencyOptions, themeOptions } from "../../lib/options";
import { useSavedIdioms } from "../../lib/saved";
import { speakIdiom } from "../../lib/speak";

type IdiomFormValues = z.infer<typeof IdiomFormSchema>;

const STORAGE_KEY = "linguistic.idioms.generate.v1";

const DEFAULTS: IdiomFormValues = {
  target_language: "French",
  native_language: "English",
  user_proficiency: "intermediate",
  theme_or_keyword: RANDOM_CHOICE,
  seed: "",
  custom_user_request: "",
};

export function IdiomGeneratorPage() {
  const saved = useSavedIdioms();
  const pair = useToolLanguagePair();
  const { remove: removeSavedIdiom, restore: restoreSavedIdiom } = saved;

  // Only idioms saved in the current target language need avoiding; other languages are not sent.
  const avoidIdioms = useMemo(() => {
    const language = pair.targetLanguage.trim().toLowerCase();
    return saved.items
      .filter((item) => item.targetLanguage.trim().toLowerCase() === language)
      .map((item) => item.idiom);
  }, [saved.items, pair.targetLanguage]);

  const run = useCallback(
    (values: IdiomFormValues) => idiomGenerateAction({ ...values, avoid_idioms: avoidIdioms }),
    [avoidIdioms]
  );

  // Removing a saved idiom is one tap, so offer Undo rather than a confirm dialog.
  const handleRemoveSaved = useCallback(
    (id: string) => {
      const item = saved.items.find((entry) => entry.id === id);
      removeSavedIdiom(id);
      if (!item) return;
      toast(`Removed "${item.idiom}" from saved`, {
        action: { label: "Undo", onClick: () => restoreSavedIdiom(item) },
      });
    },
    [saved.items, removeSavedIdiom, restoreSavedIdiom]
  );

  const persisted = usePersistedForm<IdiomFormValues, IdiomResponse>({
    schema: IdiomFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const tool = useToolRequest<IdiomFormValues, IdiomResponse>({
    run,
    onSuccess: persisted.setResult,
  });

  const errors = persisted.form.formState.errors;
  const result = tool.data ?? persisted.result;

  return (
    <ExplainerPageShell
      title="Idioms"
      description="Learn a natural idiomatic expression in a target language — its meaning, cultural context, pronunciation, and a real-life dialogue."
      busy={tool.isPending}
      busyLabel="Finding an idiom…"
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
          <ToolLanguagePair />
          <SelectField
            label="Your Proficiency"
            name="user_proficiency"
            htmlFor="user_proficiency"
            control={persisted.form.control}
            options={proficiencyOptions}
            disabled={tool.isPending}
            error={errors.user_proficiency?.message}
          />
          <CustomSelectField
            label="Theme or Keyword"
            name="theme_or_keyword"
            htmlFor="theme_or_keyword"
            control={persisted.form.control}
            options={themeOptions}
            disabled={tool.isPending}
            error={errors.theme_or_keyword?.message}
            hint="Random picks a theme for you. Choose Other / Custom to type your own."
            customPlaceholder="e.g. Patience"
          />
          <OptionalFields label="More options (custom request)">
            <TextareaField
              label="Custom Request"
              htmlFor="custom_user_request"
              placeholder="Optional — e.g. make it funny, focus on workplace use…"
              hint="Optional. Every new idiom is different, and idioms you saved are skipped."
              disabled={tool.isPending}
              {...persisted.form.register("custom_user_request")}
              error={errors.custom_user_request?.message}
            />
          </OptionalFields>
          <p className="text-xs text-muted-foreground">
            AI-generated. Your language pair, proficiency, theme, and notes are sent to an AI model. Idioms you saved in
            this language are sent too, so they are not repeated.
          </p>
          <FormActions
            isPending={tool.isPending}
            disabled={!pair.chosen}
            error={tool.error}
            submitLabel="Generate an Idiom"
            submitPendingLabel="Finding the perfect idiom…"
          />
        </form>
      }
      history={<SavedIdioms items={saved.items} onRemove={handleRemoveSaved} />}
      result={
        <div className="space-y-4">
          {result ? (
            <>
              <IdiomActions
                isSaved={saved.isSaved(result.idiom_in_target_language, pair.targetLanguage)}
                disabled={tool.isPending || !pair.chosen}
                onSpeak={() => speakIdiom(result.idiom_in_target_language, pair.targetLanguage)}
                onSave={() =>
                  saved.save(result.idiom_in_target_language, result.figurative_meaning, pair.targetLanguage)
                }
                onTryAnother={() => void persisted.form.handleSubmit(tool.execute)()}
              />
              <IdiomResult result={result} nativeLanguage={pair.nativeLanguage} />
              <IdiomPractice key={result.idiom_in_target_language} idiom={result} />
            </>
          ) : (
            <EmptyResult
              icon={MessageSquareQuote}
              title="No idiom yet"
              description="Pick a language and theme, then generate. Example: French, intermediate, theme Friendship."
            />
          )}
        </div>
      }
    />
  );
}
