// src/features/learning/trends/components/pages/TrendsPage.tsx
/**
 * Trends & Latest News page. The user types a topic and picks a time window. The
 * Server Action searches the news and returns an AI summary with links to the sources.
 */
"use client";

import { useCallback } from "react";
import type { z } from "zod";
import { Controller, useWatch } from "react-hook-form";
import { Newspaper } from "lucide-react";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { ResultHistory } from "@/features/learning/explainer/components/ResultHistory";
import { useResultHistory } from "@/features/learning/explainer/hooks/useResultHistory";
import { InputField } from "@/features/learning/explainer/components/fields";
import { EmptyState } from "@/features/common/components/states";
import { Button } from "@/components/ui/button";
import { trendsAction } from "../../actions";
import { TIME_WINDOWS, TrendsFormSchema, type TrendsFormValues, type TrendsResponse } from "../../types";
import { recentTopics } from "../../lib/recent-topics";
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
const TOPIC_CHIPS = 4;

async function runTrends(values: TrendsFormValues): Promise<TrendsResponse> {
  const outcome = await trendsAction(values);
  if (!outcome.ok) throw new Error(outcome.error);
  return outcome.data;
}

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the form is one short column that
// fits a 1366x768 screen; the topics you searched before come first as one-tap chips (examples only
// when there is no history); the empty state has a real example you can run in one tap; phone chips
// wrap instead of scrolling sideways; a thin result offers the next wider time window.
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
  const pickTopic = (topic: string) => persisted.form.setValue("topic", topic, { shouldDirty: true, shouldValidate: true });
  const tryExample = (topic: string) => {
    persisted.form.setValue("time_window", "w", { shouldDirty: true });
    pickTopic(topic);
    void submit();
  };

  const recent = recentTopics(history.entries, TOPIC_CHIPS);
  const chipTopics = recent.length > 0 ? recent : EXAMPLE_TOPICS;
  const chipLabel = recent.length > 0 ? "Recent topics" : "Try a topic";

  return (
    <ExplainerPageShell
      title="Trends & Latest News"
      hideHeading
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
        <form onSubmit={submit} className="space-y-3">
          <InputField
            label="Topic"
            htmlFor="topic"
            placeholder="e.g. Artificial intelligence"
            hint="The subject you want the latest news on"
            disabled={tool.isPending}
            {...persisted.form.register("topic")}
            error={errors.topic?.message}
          />
          <div className="space-y-1.5">
            <p id="topic-chips-label" className="text-xs font-medium text-muted-foreground">
              {chipLabel}
            </p>
            <div className="flex flex-wrap gap-2" role="group" aria-labelledby="topic-chips-label">
              {chipTopics.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  disabled={tool.isPending}
                  onClick={() => pickTopic(topic)}
                  className="min-h-11 rounded-full border border-border bg-card px-3 text-xs hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 lg:min-h-8"
                >
                  {topic}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-1.5">
            <p id="time-window-label" className="text-xs font-medium text-muted-foreground">
              Time window
            </p>
            <div className="grid grid-cols-2 gap-2 md:grid-cols-4" role="group" aria-labelledby="time-window-label">
              {TIME_WINDOWS.map((option) => {
                const selected = option.value === windowValue;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={selected}
                    disabled={tool.isPending}
                    onClick={() => persisted.form.setValue("time_window", option.value, { shouldDirty: true })}
                    className={`min-h-11 rounded-md border px-2.5 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 ${
                      selected ? "border-primary bg-primary/10" : "border-border bg-card hover:bg-accent"
                    }`}
                  >
                    <span className="block font-medium">{option.label}</span>
                    <span className="block text-xs text-muted-foreground">{option.hint}</span>
                  </button>
                );
              })}
            </div>
          </div>
          {/* Controlled by the form value, so the box and the note below it always agree. */}
          <Controller
            name="latest_only"
            control={persisted.form.control}
            render={({ field }) => (
              <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-md border border-border bg-card p-2.5 text-sm has-[:disabled]:opacity-50">
                <input
                  ref={field.ref}
                  type="checkbox"
                  name={field.name}
                  checked={Boolean(field.value)}
                  onBlur={field.onBlur}
                  onChange={(event) => field.onChange(event.target.checked)}
                  className="mt-1 h-4 w-4 accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  disabled={tool.isPending}
                />
                <span>
                  <span className="block font-medium">Latest news only</span>
                  <span className="block text-xs text-muted-foreground">
                    Adds “latest news” to the search and lists the newest stories first. Off: search the topic word for word.
                  </span>
                </span>
              </label>
            )}
          />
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
          <EmptyState
            icon={Newspaper}
            title="No news yet"
            action={
              <Button
                type="button"
                variant="outline"
                className="h-11 max-w-full whitespace-normal sm:h-9"
                disabled={tool.isPending}
                onClick={() => tryExample(EXAMPLE_TOPICS[0])}
              >
                Try “{EXAMPLE_TOPICS[0]}” for the past week
              </Button>
            }
          >
            <p>
              Pick a topic and a time window. You get a short brief of what changed, the stories behind it, and a line on
              why each one matters.
            </p>
          </EmptyState>
        )
      }
    />
  );
}
