// src/features/learning/motivation/components/pages/MotivationQuotePage.tsx
/**
 * Motivational Quote tool page. Prefilled, localStorage-persisted form wired to
 * the quote Server Action with full loading/error UX.
 */
"use client";

import { useCallback } from "react";
import type { z } from "zod";
import { useWatch } from "react-hook-form";
import { Flame } from "lucide-react";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import {
  CustomSelectField,
  InputField,
  SelectField,
  TextareaField,
} from "@/features/learning/explainer/components/fields";
import { RANDOM_CHOICE } from "@/lib/random-choice";
import { MotivationQuoteFormSchema, MotivationResponseSchema, type MotivationResponse } from "../../types";
import { motivationQuoteAction } from "../../actions/quote";
import { MotivationQuoteResult } from "../results/MotivationQuoteResult";
import { quoteTypeOptions, seedTopicOptions } from "../../lib/options";
import { summariseQuote, type HistoryEntry } from "../../lib/history";
import { useResultHistory } from "../../hooks/useResultHistory";
import { MotivationHistory } from "../MotivationHistory";

type MotivationQuoteFormValues = z.infer<typeof MotivationQuoteFormSchema>;

const STORAGE_KEY = "learning.motivation.quote.v1";
const HISTORY_KEY = "learning.motivation.quote.history.v1";

const SOURCE_OPTIONS = [
  { value: "llm", label: "AI (personalized to you)" },
  { value: "api", label: "Quote API (random, no AI)" },
];

const DEFAULTS: MotivationQuoteFormValues = {
  quote_source: "llm",
  seed_topic: RANDOM_CHOICE,
  quote_type: RANDOM_CHOICE,
  user_feeling: "I feel overwhelmed by a big deadline.",
  api_keyword: "",
  api_author: "",
};

export function MotivationQuotePage() {
  const persisted = usePersistedForm<MotivationQuoteFormValues, MotivationResponse>({
    schema: MotivationQuoteFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const { setResult } = persisted;
  const history = useResultHistory(HISTORY_KEY, MotivationResponseSchema);
  const { record } = history;
  const handleSuccess = useCallback(
    (next: MotivationResponse) => {
      setResult(next);
      record(next);
    },
    [setResult, record]
  );
  const tool = useToolRequest<MotivationQuoteFormValues, MotivationResponse>({
    run: motivationQuoteAction,
    onSuccess: handleSuccess,
  });

  // Showing a saved result: clear the last live run so the saved one is what the page shows.
  function showFromHistory(entry: HistoryEntry<MotivationResponse>) {
    tool.reset();
    setResult(entry.result);
  }

  const errors = persisted.form.formState.errors;
  const result = tool.data ?? persisted.result;
  const source = useWatch({ control: persisted.form.control, name: "quote_source" });
  const usesAi = source !== "api";

  return (
    <ExplainerPageShell
      title="Motivational Quote"
      description="Get a quote from the AI, matched to your emotional state, or a random quote from the Quote API. In AI mode, your feeling and choices are sent to an AI model."
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={persisted.resetDraft}
          onClear={persisted.clearDraft}
          disabled={tool.isPending}
          confirmReset
        />
      }
      busy={tool.isPending}
      busyLabel="Crafting your quote…"
      hasResult={Boolean(result)}
      form={
        <form onSubmit={persisted.form.handleSubmit(tool.execute)} className="space-y-4">
          <SelectField
            label="Quote Source"
            name="quote_source"
            htmlFor="quote_source"
            control={persisted.form.control}
            options={SOURCE_OPTIONS}
            disabled={tool.isPending}
            error={errors.quote_source?.message}
            hint="AI writes a quote for your mood and topic. The Quote API returns a random quote without using AI."
          />
          {usesAi && (
            <>
              <CustomSelectField
                label="Seed Topic"
                name="seed_topic"
                htmlFor="seed_topic"
                control={persisted.form.control}
                options={seedTopicOptions}
                disabled={tool.isPending}
                error={errors.seed_topic?.message}
                hint="Random picks a topic for you. Choose Other / Custom to type your own."
                customPlaceholder="e.g. Letting go"
              />
              <CustomSelectField
                label="Quote Style"
                name="quote_type"
                htmlFor="quote_type"
                control={persisted.form.control}
                options={quoteTypeOptions}
                disabled={tool.isPending}
                error={errors.quote_type?.message}
                hint="Random picks a style for you. Choose Other / Custom to type your own."
                customPlaceholder="e.g. playful"
              />
              <TextareaField
                label="How You're Feeling"
                htmlFor="user_feeling"
                placeholder="e.g. I feel overwhelmed."
                disabled={tool.isPending}
                {...persisted.form.register("user_feeling")}
                error={errors.user_feeling?.message}
              />
            </>
          )}
          {!usesAi && (
            <>
              <InputField
                label="Keyword (optional)"
                htmlFor="api_keyword"
                placeholder="e.g. courage"
                disabled={tool.isPending}
                hint="Only quotes that contain this word are picked."
                {...persisted.form.register("api_keyword")}
                error={errors.api_keyword?.message}
              />
              <InputField
                label="Author (optional)"
                htmlFor="api_author"
                placeholder="e.g. Seneca"
                disabled={tool.isPending}
                hint="Only quotes by authors whose name contains this text are picked."
                {...persisted.form.register("api_author")}
                error={errors.api_author?.message}
              />
            </>
          )}
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel="Generate Quote"
            submitPendingLabel="Crafting your quote…"
          />
        </form>
      }
      result={
        <div className="space-y-4">
          {result ? (
            <MotivationQuoteResult
              result={result}
              onRegenerate={() => void persisted.form.handleSubmit(tool.execute)()}
            />
          ) : (
            <EmptyResult
              icon={Flame}
              title="No quote yet"
              description={`Tell us how you feel and generate. Try: “I feel overwhelmed by a big deadline.” or “I keep putting off hard tasks.”`}
            />
          )}
          <MotivationHistory
            title="Quote history"
            entries={history.entries}
            summarise={summariseQuote}
            onPick={showFromHistory}
            onToggleFavourite={history.toggleFavourite}
            onClear={history.clear}
            disabled={tool.isPending}
          />
        </div>
      }
    />
  );
}
