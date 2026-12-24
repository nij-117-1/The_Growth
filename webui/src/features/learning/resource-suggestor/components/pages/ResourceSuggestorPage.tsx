// src/features/learning/resource-suggestor/components/pages/ResourceSuggestorPage.tsx
/**
 * Resource Suggestor tool page. Prefilled, localStorage-persisted form wired
 * to the resource-suggest Server Action with full loading/error UX. Keeps the
 * last 10 runs in a local history, and lets the user refine a result with one
 * constraint (more videos, more free, shorter path).
 */
"use client";

import { useCallback } from "react";
import type { z } from "zod";
import { useWatch } from "react-hook-form";
import { BookMarked } from "lucide-react";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { CustomSelectField, InputField, TextareaField } from "@/features/learning/explainer/components/fields";
import { formatOptions } from "../../lib/options";
import {
  ResourceSuggestorFormSchema,
  SEARCH_MODES,
  type RefinementId,
  type ResourceSuggestorFormValues,
  type ResourceSuggestorResponse,
  type ResourceSuggestorRunInput,
  type SearchMode,
} from "../../types";
import { resourceSuggestAction } from "../../actions/suggest";
import { useSuggestHistory, type SuggestHistoryEntry } from "../../hooks/useSuggestHistory";
import { ResourceSuggestorResult, type ResourceProgressPatch } from "../results/ResourceSuggestorResult";
import { SuggestHistoryPanel } from "../history/SuggestHistoryPanel";

type ResourceSuggestorFormInput = z.infer<typeof ResourceSuggestorFormSchema>;

/** One finished run: the inputs used, the refine constraint (if any), and the output. */
interface SuggestRunOutput {
  form: ResourceSuggestorFormValues;
  refinement?: RefinementId;
  result: ResourceSuggestorResponse;
}

const STORAGE_KEY = "learning.resource-suggestor.suggest.v1";

const DEFAULTS: ResourceSuggestorFormInput = {
  background_subject: "Python programming and basic statistics",
  target_topic: "Machine Learning and Deep Learning",
  preferred_format: "any",
  additional_preferences: "",
  search_mode: "web",
};

const MODE_NOTES: Record<SearchMode, string> = {
  web: "Sends searches built from your topic and level to a web search engine, then your background, topic, format and preferences to the AI model for your account. Failed runs keep your inputs.",
  llm: "Sends your background, target topic, format and preferences to the AI model for your account. Nothing is searched. Failed runs keep your inputs.",
};

/** Module-level so the tool hook keeps a stable `run` function. */
async function runSuggest(input: ResourceSuggestorRunInput): Promise<SuggestRunOutput> {
  const { refinement, ...form } = input;
  const outcome = await resourceSuggestAction(input);
  if (!outcome.ok) throw new Error(outcome.error);
  return { form, refinement, result: outcome.data };
}

/** Short random id for a run. Avoids crypto.randomUUID, which is missing on http LAN origins. */
function newRunId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function ResourceSuggestorPage() {
  const persisted = usePersistedForm<ResourceSuggestorFormInput, ResourceSuggestorResponse>({
    schema: ResourceSuggestorFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const { setResult } = persisted;
  const history = useSuggestHistory();
  const { add: addHistory, updateResult: updateHistoryResult } = history;

  const onSuccess = useCallback(
    (output: SuggestRunOutput) => {
      const id = newRunId();
      const stamped: ResourceSuggestorResponse = { ...output.result, run_id: id };
      setResult(stamped);
      addHistory({
        id,
        savedAt: new Date().toISOString(),
        form: output.form,
        refinement: output.refinement,
        result: stamped,
      } satisfies SuggestHistoryEntry);
    },
    [setResult, addHistory],
  );

  const tool = useToolRequest<ResourceSuggestorRunInput, SuggestRunOutput>({
    run: runSuggest,
    onSuccess,
  });

  const errors = persisted.form.formState.errors;
  const searchMode = useWatch({ control: persisted.form.control, name: "search_mode" });
  const activeMode = SEARCH_MODES.find((m) => m.value === searchMode) ?? SEARCH_MODES[0];
  // Single source of truth: saved/done edits must show at once, so read the persisted result.
  const result = persisted.result;

  const submit = persisted.form.handleSubmit((values) => tool.execute(values));

  function refine(refinement: RefinementId) {
    void persisted.form.handleSubmit((values) => tool.execute({ ...values, refinement }))();
  }

  function updateProgress(index: number, patch: ResourceProgressPatch) {
    if (!result) return;
    const next: ResourceSuggestorResponse = {
      ...result,
      recommended_resources: result.recommended_resources.map((r, i) => (i === index ? { ...r, ...patch } : r)),
    };
    setResult(next);
    if (result.run_id) updateHistoryResult(result.run_id, next);
  }

  function openHistoryEntry(entry: SuggestHistoryEntry) {
    tool.reset();
    persisted.form.reset(entry.form);
    setResult(entry.result);
  }

  return (
    <ExplainerPageShell
      title="Resource Suggestor"
      description="Skip the hunt for good material: say what you know and what you want to learn, and get a short ordered list of where to start."
      hasResult={Boolean(result)}
      busy={tool.isPending}
      busyLabel="Finding resources… this can take a while. You can keep this page open."
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={persisted.resetDraft}
          onClear={persisted.clearDraft}
          disabled={tool.isPending}
        />
      }
      form={
        <form onSubmit={submit} className="space-y-4">
          <InputField
            label="What you already know"
            htmlFor="background_subject"
            placeholder="e.g. Python programming and basic statistics"
            disabled={tool.isPending}
            {...persisted.form.register("background_subject")}
            error={errors.background_subject?.message}
          />
          <InputField
            label="What you want to learn"
            htmlFor="target_topic"
            placeholder="e.g. Machine Learning and Deep Learning"
            disabled={tool.isPending}
            {...persisted.form.register("target_topic")}
            error={errors.target_topic?.message}
          />
          <CustomSelectField
            label="Preferred Format"
            name="preferred_format"
            htmlFor="preferred_format"
            control={persisted.form.control}
            options={formatOptions}
            disabled={tool.isPending}
            error={errors.preferred_format?.message}
            customPlaceholder="e.g. podcasts, interactive tutorials"
          />
          <OptionalFields>
            <TextareaField
              label="Additional Preferences"
              htmlFor="additional_preferences"
              placeholder="e.g. I prefer video tutorials and hands-on projects. I can dedicate 10 hours per week."
              hint="Optional — learning style, time, format, difficulty, constraints"
              disabled={tool.isPending}
              {...persisted.form.register("additional_preferences")}
              error={errors.additional_preferences?.message}
            />
          </OptionalFields>
          <div className="space-y-2">
            <p id="search-mode-label" className="text-sm font-medium">
              How to find resources
            </p>
            <div className="grid gap-2 sm:grid-cols-2" role="group" aria-labelledby="search-mode-label">
              {SEARCH_MODES.map((mode) => {
                const selected = mode.value === searchMode;
                return (
                  <button
                    key={mode.value}
                    type="button"
                    aria-pressed={selected}
                    disabled={tool.isPending}
                    onClick={() => persisted.form.setValue("search_mode", mode.value, { shouldDirty: true })}
                    className={`min-h-11 rounded-md border p-3 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 ${
                      selected ? "border-primary bg-primary/10" : "border-border bg-card hover:bg-accent"
                    }`}
                  >
                    <span className="block font-medium">{mode.label}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">{mode.hint}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel={activeMode.value === "web" ? "Search & Suggest" : "Suggest Resources"}
            submitPendingLabel={activeMode.value === "web" ? "Searching the web…" : "Asking the model…"}
            note={MODE_NOTES[activeMode.value]}
          />
        </form>
      }
      history={
        <SuggestHistoryPanel
          entries={history.entries}
          activeId={result?.run_id ?? null}
          onOpen={openHistoryEntry}
          onClear={history.clear}
          disabled={tool.isPending}
        />
      }
      result={
        result ? (
          <ResourceSuggestorResult
            result={result}
            onRegenerate={() => void submit()}
            onProgress={updateProgress}
            onRefine={refine}
            busy={tool.isPending}
          />
        ) : (
          <EmptyResult
            icon={BookMarked}
            title="No resources yet"
            description="Fill in the form and generate to see resources here. Try: “Python for data science” to “Deep learning”, or “Statistics basics” to “Causal inference”."
          />
        )
      }
    />
  );
}
