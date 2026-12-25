// src/features/linguistic/rewriter/components/pages/RewriterPage.tsx
/**
 * Rewriter tool page: paste text, pick what should change, read the rewrite and why.
 * The draft and the last 20 rewrites are kept in the browser.
 */
"use client";

import { useMemo, useState } from "react";
import { Wand2 } from "lucide-react";
import { useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useResultHistory } from "@/features/learning/explainer/hooks/useResultHistory";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { ResultHistory } from "@/features/learning/explainer/components/ResultHistory";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { CustomSelectField, TextareaField } from "@/features/learning/explainer/components/fields";
import {
  ORIGINAL_TEXT_MAX,
  RewriteFormSchema,
  RewriteOutcomeSchema,
  type RewriteFormValues,
  type RewriteOutcome,
} from "../../types";
import { rewriterProcessAction } from "../../actions/process";
import { RewriterResult } from "../results/RewriterResult";
import { FixItFirst } from "../FixItFirst";
import { useLanguagePair } from "@/features/linguistic/language-profiles/components/LanguagePairProvider";
import { examplesFor } from "@/features/linguistic/translator/lib/examples";
import { KEEP_TONE, adjustments, audienceOptions, examples, goalOptions, toneOptions } from "../../lib/options";

const STORAGE_KEY = "linguistic.rewriter.process.v1";
const HISTORY_KEY = "linguistic.rewriter.process.history.v1";

const DEFAULTS: RewriteFormValues = {
  original_text: "",
  target_tone: KEEP_TONE,
  audience: "general readers",
  transformation_goal: "paraphrase",
  custom_instructions: "",
};

/** Keeps the request with the result. Module scope, so its identity is stable. */
async function runRewrite(values: RewriteFormValues): Promise<RewriteOutcome> {
  const response = await rewriterProcessAction(values);
  if (!response.ok) throw new Error(response.error);
  return { ...response.data, source_text: values.original_text, request: values };
}

/** True when the form no longer matches what the shown result was made from. */
function isStale(result: RewriteOutcome, form: Partial<RewriteFormValues>): boolean {
  const made: Partial<RewriteFormValues> = result.request ?? { original_text: result.source_text };
  return (Object.keys(made) as (keyof RewriteFormValues)[]).some(
    (key) => made[key] !== undefined && made[key].trim() !== (form[key] ?? "").trim()
  );
}

export function RewriterPage() {
  // Bumped when a saved entry is reopened, so phones move to the result page.
  const [openedKey, setOpenedKey] = useState(0);
  const [fixFirst, setFixFirst] = useState(false);
  const persisted = usePersistedForm<RewriteFormValues, RewriteOutcome>({
    schema: RewriteFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const history = useResultHistory<RewriteFormValues, RewriteOutcome>({
    storageKey: HISTORY_KEY,
    formSchema: RewriteFormSchema,
  });
  const tool = useToolRequest<RewriteFormValues, RewriteOutcome>({
    run: runRewrite,
    onSuccess: (next, input) => {
      persisted.setResult(next);
      history.add(input.original_text.replace(/\s+/g, " "), input, next);
    },
  });

  const { form } = persisted;
  const errors = form.formState.errors;
  const values = useWatch({ control: form.control });
  // Stored data is checked before use, so a damaged draft cannot break the page.
  const result = useMemo(() => {
    const parsed = RewriteOutcomeSchema.safeParse(persisted.result);
    return parsed.success ? parsed.data : null;
  }, [persisted.result]);

  // Examples in the language being learned, when there are some; otherwise the English set.
  const { profile, chosen } = useLanguagePair();
  const localExamples = chosen && profile.targetLanguage.toLowerCase() !== "english" ? examplesFor(profile.targetLanguage) : [];
  const starters = localExamples.length
    ? localExamples.map((text, index) => ({
        label: `Example ${index + 1}`,
        values: { ...examples[0].values, original_text: text, target_tone: KEEP_TONE },
      }))
    : examples;

  const length = values.original_text?.length ?? 0;
  const goalHint = goalOptions.find((goal) => goal.value === values.transformation_goal)?.hint;
  const submit = form.handleSubmit(tool.execute);

  function fill(next: Partial<RewriteFormValues>) {
    for (const [key, value] of Object.entries(next) as [keyof RewriteFormValues, string][]) {
      form.setValue(key, value, { shouldDirty: true, shouldValidate: form.formState.isSubmitted });
    }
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
      title="Rewriter"
      description="Make your writing clearer or change its tone, and see what was changed and why."
      hasResult={Boolean(result)}
      backLabel="Back to my text"
      busy={tool.isPending}
      busyLabel="Rewriting your text…"
      onStop={tool.cancel}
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
          <div className="space-y-2">
            <TextareaField
              label="Your text"
              htmlFor="original_text"
              placeholder="Paste or type an email, message, paragraph…"
              className="min-h-40"
              dir="auto"
              disabled={tool.isPending}
              hint={`${length} / ${ORIGINAL_TEXT_MAX} characters`}
              {...form.register("original_text")}
              error={errors.original_text?.message}
            />
            {length === 0 && (
              <div className="flex flex-wrap items-center gap-2 max-md:grid max-md:grid-cols-3">
                <span className="text-sm text-muted-foreground max-md:col-span-full sm:text-xs">Try an example:</span>
                {starters.map((example) => (
                  <Button
                    key={example.label}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-11 sm:h-8 sm:max-md:h-11"
                    disabled={tool.isPending}
                    onClick={() => fill(example.values)}
                  >
                    {example.label}
                  </Button>
                ))}
              </div>
            )}
          </div>

          <fieldset className="space-y-1.5" disabled={tool.isPending} aria-describedby="goal-hint">
            <legend className="mb-1.5 text-sm font-medium">What should change?</legend>
            <div className="flex flex-wrap gap-2 max-md:grid max-md:grid-cols-6">
              {goalOptions.map((goal) => (
                <label
                  key={goal.value}
                  className="flex min-h-11 flex-1 cursor-pointer items-center justify-center whitespace-nowrap rounded-md border border-border px-3 text-sm has-checked:border-primary has-checked:bg-primary/10 has-checked:font-medium has-focus-visible:ring-2 has-focus-visible:ring-ring has-disabled:cursor-default has-disabled:opacity-50 sm:min-h-9 max-md:col-span-2 max-md:px-1 max-md:[&:nth-child(n+4)]:col-span-3 sm:max-md:min-h-11"
                >
                  <input type="radio" value={goal.value} className="sr-only" {...form.register("transformation_goal")} />
                  {goal.label}
                </label>
              ))}
            </div>
            <p id="goal-hint" className="text-sm text-muted-foreground sm:text-xs">
              {goalHint}
            </p>
          </fieldset>

          <CustomSelectField
            label="Tone"
            name="target_tone"
            htmlFor="target_tone"
            control={form.control}
            options={toneOptions}
            disabled={tool.isPending}
            error={errors.target_tone?.message}
            customPlaceholder="e.g. warm, playful"
          />

          <OptionalFields label="More options (audience, instructions)">
            <CustomSelectField
              label="Audience"
              name="audience"
              htmlFor="audience"
              control={form.control}
              options={audienceOptions}
              disabled={tool.isPending}
              error={errors.audience?.message}
              customPlaceholder="e.g. new hires"
            />
            <TextareaField
              label="Instructions (optional)"
              htmlFor="custom_instructions"
              placeholder="e.g. British English, under 50 words, keep the greeting"
              dir="auto"
              disabled={tool.isPending}
              {...form.register("custom_instructions")}
              error={errors.custom_instructions?.message}
            />
          </OptionalFields>

          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-primary" checked={fixFirst} onChange={(event) => setFixFirst(event.target.checked)} />
            Let me fix it first (hide the AI version until I have tried)
          </label>

          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel="Rewrite"
            submitPendingLabel="Rewriting…"
            note="Your text and these settings, plus your active master subject if set, are sent to an AI model."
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
            {isStale(result, values) && !tool.isPending && (
              <p role="status" className="rounded-lg border border-border bg-muted/50 p-3 text-sm text-muted-foreground">
                Your text or settings changed. This result is from before; press Rewrite to update it.
              </p>
            )}
            <FixItFirst key={result.rewritten_text} active={fixFirst} original={result.source_text ?? ""} hints={result.improvements_made}>
            <RewriterResult
              result={result}
              actions={
                <ResultActions
                  getText={() => result.rewritten_text.trim()}
                  filename="rewritten-text"
                  onRegenerate={() => void submit()}
                  disabled={tool.isPending}
                />
              }
            />
            </FixItFirst>
            <div role="group" aria-label="Adjust the rewrite" className="flex flex-wrap items-center gap-2 max-md:grid max-md:grid-cols-2">
              <span className="text-sm text-muted-foreground max-md:col-span-full">Try again:</span>
              {adjustments.map((adjustment) => (
                <Button
                  key={adjustment.label}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-11 sm:h-8 max-md:last:odd:col-span-1 sm:max-md:h-11"
                  disabled={tool.isPending}
                  onClick={() => {
                    fill(adjustment.change);
                    void submit();
                  }}
                >
                  {adjustment.label}
                </Button>
              ))}
            </div>
          </div>
        ) : (
          <EmptyResult
            icon={Wand2}
            title="Your rewrite will appear here"
            description="Paste your text and press Rewrite. You get a version ready to copy, the changed words marked, and the reason for each change."
          />
        )
      }
    />
  );
}
