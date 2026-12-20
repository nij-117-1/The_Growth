// src/features/linguistic/sentence-of-the-day/components/pages/SentenceOfTheDayPage.tsx
/**
 * Sentence of the Day tool page. Prefilled, localStorage-persisted form wired
 * to the sentence of the day Server Action with full loading/error UX. The
 * day's sentence is stored per user on the server, and earlier ones can be reopened.
 */
"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import type { z } from "zod";
import { Quote } from "lucide-react";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import {
  SelectField,
} from "@/features/learning/explainer/components/fields";
import { SentenceFormSchema, type SentenceResponse } from "../../types";
import { sentenceOfTheDayAction } from "../../actions/generate";
import { SentenceOfTheDayResult } from "../results/SentenceOfTheDayResult";
import { SentenceHistory } from "../results/SentenceHistory";
import { complexityLevelOptions, contextSettingOptions } from "../../lib/options";
import { RANDOM_CHOICE } from "@/lib/random-choice";
import { ToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";
import { useLanguagePair } from "@/features/linguistic/language-profiles/components/LanguagePairProvider";

type SentenceFormValues = z.infer<typeof SentenceFormSchema>;

const STORAGE_KEY = "linguistic.sentence-of-the-day.generate.v1";
const BUSY_LABEL = "Choosing today's sentence…";

const DEFAULTS: SentenceFormValues = {
  target_language: "Spanish",
  native_language: "English",
  context_setting: RANDOM_CHOICE,
  complexity_level: RANDOM_CHOICE,
};

interface SentenceOfTheDayPageProps {
  /** The learner's stored sentences, newest first (read on the server). */
  history: SentenceResponse[];
}

export function SentenceOfTheDayPage({ history }: SentenceOfTheDayPageProps) {
  const router = useRouter();
  const { chosen } = useLanguagePair();
  const persisted = usePersistedForm<SentenceFormValues, SentenceResponse>({
    schema: SentenceFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const { setResult } = persisted;
  // A new sentence is stored on the server, so reload the history list too.
  const onSuccess = useCallback(
    (next: SentenceResponse) => {
      setResult(next);
      router.refresh();
    },
    [setResult, router]
  );
  const tool = useToolRequest<SentenceFormValues, SentenceResponse>({
    run: sentenceOfTheDayAction,
    onSuccess,
  });

  const errors = persisted.form.formState.errors;
  const result = tool.data ?? persisted.result;

  function openEarlier(entry: SentenceResponse) {
    tool.reset();
    setResult(entry);
  }

  return (
    <ExplainerPageShell
      title="Sentence of the Day"
      description="Discover the daily featured sentence in a target language — grammar, culture, and natural variations."
      hasResult={Boolean(result)}
      busy={tool.isPending}
      busyLabel={BUSY_LABEL}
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
            label="Context Setting"
            name="context_setting"
            htmlFor="context_setting"
            control={persisted.form.control}
            options={contextSettingOptions}
            disabled={tool.isPending}
            error={errors.context_setting?.message}
          />
          <SelectField
            label="Complexity Level"
            name="complexity_level"
            htmlFor="complexity_level"
            control={persisted.form.control}
            options={complexityLevelOptions}
            disabled={tool.isPending}
            error={errors.complexity_level?.message}
          />
          <p className="text-xs text-muted-foreground">
            AI-generated. The model receives your saved language pair, today&apos;s date, and the context and
            level you choose. Each day and set of choices gives one sentence; changing a choice gives a different one.
          </p>
          <FormActions
            isPending={tool.isPending}
            disabled={!chosen}
            error={tool.error}
            submitLabel="Get Sentence of the Day"
            submitPendingLabel={BUSY_LABEL}
          />
        </form>
      }
      result={
        <div className="space-y-4">
          {/* Always mounted, so the "ready" message is announced when the result arrives. */}
          <p role="status" className="sr-only">
            {tool.data && !tool.isPending ? "Today's sentence is ready." : ""}
          </p>
          {result ? (
            <SentenceOfTheDayResult result={result} />
          ) : (
            <EmptyResult
              icon={Quote}
              title="No sentence yet"
              description="Pick a language, context, and level to get today's sentence with its full story. For example: a casual sentence for a beginner, or a business sentence for an advanced learner."
            />
          )}
          <SentenceHistory
            entries={history}
            current={result}
            onOpen={openEarlier}
            disabled={tool.isPending}
          />
        </div>
      }
    />
  );
}
