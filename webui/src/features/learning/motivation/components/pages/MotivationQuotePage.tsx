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
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { EmptyState } from "@/features/common/components/states";
import {
  CustomSelectField,
  InputField,
  SelectField,
  TextareaField,
} from "@/features/learning/explainer/components/fields";
import { RANDOM_CHOICE } from "@/lib/random-choice";
import { MotivationQuoteFormSchema, MotivationResponseSchema, type MotivationResponse } from "../../types";
import { motivationQuoteAction } from "../../actions/quote";
import { unwrap } from "../../lib/outcome";
import { MotivationQuoteResult } from "../results/MotivationQuoteResult";
import { moodOptions, quoteTypeOptions, seedTopicOptions } from "../../lib/options";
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
  user_feeling: "",
  api_keyword: "",
  api_author: "",
};

async function runQuote(values: MotivationQuoteFormValues): Promise<MotivationResponse> {
  return unwrap(await motivationQuoteAction(values));
}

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
    run: runQuote,
    onSuccess: handleSuccess,
  });

  // Showing a saved result: clear the last live run so the saved one is what the page shows.
  function showFromHistory(entry: HistoryEntry<MotivationResponse>) {
    tool.reset();
    setResult(entry.result);
  }

  const errors = persisted.form.formState.errors;
  const result = persisted.result;
  const source = useWatch({ control: persisted.form.control, name: "quote_source" });
  const usesAi = source !== "api";

  return (
    <ExplainerPageShell
      title="Motivational Quote"
      description="A short lift when you are stuck: say how you feel, get words for it and one small step to take now."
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
          {usesAi && (
            <>
              <TextareaField
                label="How are you feeling?"
                htmlFor="user_feeling"
                placeholder="e.g. I feel overwhelmed by a big deadline."
                disabled={tool.isPending}
                {...persisted.form.register("user_feeling")}
                error={errors.user_feeling?.message}
              />
              <div className="flex flex-wrap gap-2" role="group" aria-label="Quick moods">
                {moodOptions.map((mood) => (
                  <button
                    key={mood.value}
                    type="button"
                    disabled={tool.isPending}
                    onClick={() => persisted.form.setValue("user_feeling", mood.label, { shouldDirty: true, shouldValidate: true })}
                    className="min-h-11 rounded-full border border-border bg-card px-3 text-xs hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 lg:min-h-8"
                  >
                    {mood.label}
                  </button>
                ))}
              </div>
            </>
          )}
          <OptionalFields>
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
          </OptionalFields>
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel={usesAi ? "Get my quote" : "Get a quote"}
            submitPendingLabel="Crafting your quote…"
            note={
              usesAi
                ? "Your feeling, topic and style go to the AI model for your account."
                : "A random quote from ZenQuotes. Nothing you typed about your mood is sent."
            }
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
            <EmptyState icon={Flame} title="No quote yet">
              <p>
                Tap a mood, or describe how you feel, then choose “Get my quote”. For example, “Overwhelmed” gives a
                short quote for that feeling and one small step to take now. The AI writes it, and the page says so.
              </p>
            </EmptyState>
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
