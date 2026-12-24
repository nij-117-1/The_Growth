// src/features/learning/trends/components/pages/TrendsPage.tsx
/**
 * Trends & Latest News page. The user types a topic and picks a time window. The
 * Server Action searches the news and returns an AI summary with links to the sources.
 */
"use client";

import { useCallback } from "react";
import type { z } from "zod";
import { useWatch } from "react-hook-form";
import { Newspaper } from "lucide-react";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { ResultHistory } from "@/features/learning/explainer/components/ResultHistory";
import { useResultHistory } from "@/features/learning/explainer/hooks/useResultHistory";
import { InputField } from "@/features/learning/explainer/components/fields";
import { trendsAction } from "../../actions";
import { TIME_WINDOWS, TrendsFormSchema, type TrendsFormValues, type TrendsResponse } from "../../types";
import { TrendsResult } from "../results/TrendsResult";

type TrendsFormInput = z.infer<typeof TrendsFormSchema>;

const STORAGE_KEY = "learning.trends.v1";
const HISTORY_KEY = "learning.trends.history.v1";

const DEFAULTS: TrendsFormInput = {
  topic: "",
  time_window: "w",
  latest_only: true,
};

const EXAMPLE_TOPICS = ["Artificial intelligence", "Renewable energy", "Cybersecurity", "Electric vehicles"];

async function runTrends(values: TrendsFormValues): Promise<TrendsResponse> {
  const outcome = await trendsAction(values);
  if (!outcome.ok) throw new Error(outcome.error);
  return outcome.data;
}

export function TrendsPage() {
  const persisted = usePersistedForm<TrendsFormInput, TrendsResponse>({
    schema: TrendsFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const { setResult } = persisted;

  const history = useResultHistory<TrendsFormInput, TrendsResponse>({
    storageKey: HISTORY_KEY,
    formSchema: TrendsFormSchema,
  });
  const { add } = history;

  const onSuccess = useCallback(
    (next: TrendsResponse, input: TrendsFormValues) => {
      setResult(next);
      if (next.items.length > 0) add(next.topic, input, next);
    },
    [setResult, add],
  );
  const tool = useToolRequest<TrendsFormValues, TrendsResponse>({ run: runTrends, onSuccess });

  const openEntry = (id: string) => {
    const entry = history.entries.find((e) => e.id === id);
    if (!entry) return;
    persisted.form.reset(entry.form, { keepDefaultValues: true });
    setResult(entry.result);
  };

  const errors = persisted.form.formState.errors;
  const windowValue = useWatch({ control: persisted.form.control, name: "time_window" });
  const latestOnly = useWatch({ control: persisted.form.control, name: "latest_only" });
  const activeWindow = TIME_WINDOWS.find((w) => w.value === windowValue) ?? TIME_WINDOWS[1];
  // Read the persisted result so the page and the saved draft always agree.
  const result = persisted.result;

  const submit = persisted.form.handleSubmit((values) => tool.execute(values));
  const searchWindow = (time_window: TrendsFormInput["time_window"]) => {
    persisted.form.setValue("time_window", time_window, { shouldDirty: true });
    void submit();
  };

  return (
    <ExplainerPageShell
      title="Trends & Latest News"
      description="Catch up on what changed in your field in a couple of minutes: a short brief, with a link to every story behind it."
      hasResult={Boolean(result)}
      busy={tool.isPending}
      busyLabel="Searching the news… this can take a moment."
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={persisted.resetDraft}
          onClear={persisted.clearDraft}
          disabled={tool.isPending}
        />
      }
      history={
        <ResultHistory entries={history.entries} onOpen={openEntry} onClear={history.clear} disabled={tool.isPending} />
      }
      form={
        <form onSubmit={submit} className="space-y-4">
          <InputField
            label="Topic"
            htmlFor="topic"
            placeholder="e.g. Artificial intelligence"
            hint="What you want the latest news on"
            disabled={tool.isPending}
            {...persisted.form.register("topic")}
            error={errors.topic?.message}
          />
          <div className="flex flex-wrap gap-2 max-md:flex-nowrap max-md:overflow-x-auto max-md:py-1" aria-label="Example topics">
            {EXAMPLE_TOPICS.map((example) => (
              <button
                key={example}
                type="button"
                disabled={tool.isPending}
                onClick={() => persisted.form.setValue("topic", example, { shouldDirty: true, shouldValidate: true })}
                className="min-h-11 rounded-full border border-border bg-card px-3 text-xs max-md:shrink-0 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
              >
                {example}
              </button>
            ))}
          </div>
          <div className="space-y-2">
            <p id="time-window-label" className="text-sm font-medium">
              Time window
            </p>
            <div className="grid gap-2 sm:grid-cols-2 max-md:grid-cols-2" role="group" aria-labelledby="time-window-label">
              {TIME_WINDOWS.map((option) => {
                const selected = option.value === windowValue;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={selected}
                    disabled={tool.isPending}
                    onClick={() => persisted.form.setValue("time_window", option.value, { shouldDirty: true })}
                    className={`min-h-11 rounded-md border p-3 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 ${
                      selected ? "border-primary bg-primary/10" : "border-border bg-card hover:bg-accent"
                    }`}
                  >
                    <span className="block font-medium">{option.label}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">{option.hint}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-md border border-border bg-card p-3 text-sm has-[:disabled]:opacity-50">
            <input
              type="checkbox"
              className="mt-1 h-4 w-4 accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              disabled={tool.isPending}
              {...persisted.form.register("latest_only")}
            />
            <span>
              <span className="block font-medium">Latest news only</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">
                Adds “latest news” to your search and shows the newest stories first. Turn it off to search your topic exactly as typed.
              </span>
            </span>
          </label>
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel="Find latest news"
            submitPendingLabel="Searching the news…"
            note={`Sends the search query (${latestOnly ? "with “latest news” added" : "your topic as typed"}) and the time window (${activeWindow.label.toLowerCase()}) to the news search. The headlines and snippets it finds are then sent to the AI model for your account to summarise. Nothing else is sent.`}
          />
        </form>
      }
      result={
        result ? (
          <TrendsResult
            result={result}
            onRefresh={() => void submit()}
            onSearchWindow={searchWindow}
            busy={tool.isPending}
          />
        ) : (
          <EmptyResult
            icon={Newspaper}
            title="No news yet"
            description="Type a topic, pick a time window, and search. Try “Artificial intelligence” with the past week."
          />
        )
      }
    />
  );
}
