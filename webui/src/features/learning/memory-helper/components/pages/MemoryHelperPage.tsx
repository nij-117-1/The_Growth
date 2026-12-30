// src/features/learning/memory-helper/components/pages/MemoryHelperPage.tsx
/**
 * Memory Helper tool page. Prefilled, localStorage-persisted form wired to the
 * memory process Server Action with full loading/error UX.
 */
"use client";

import { unwrap } from "@/features/learning/memory-helper/lib/action-result";
import { startTransition, useEffect, useMemo, useState } from "react";
import type { z } from "zod";
import { AlertTriangle, Brain } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/features/common/components/states";
import { SaveSetButton } from "@/features/learning/memory-revision/components/SaveSetButton";
import { getMemorySetAction, setMemorySetProgressAction } from "@/features/learning/memory-revision/actions/crud";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { SelectField, TextareaField } from "@/features/learning/explainer/components/fields";
import { MemoryRequestFormSchema, type MemoryResponse } from "../../types";
import { useSubjectStorageKey } from "@/features/master-subject/components/subject-scope-provider";
import { memoryProcessAction } from "../../actions/process";
import { MemoryProcessResult } from "../results/MemoryProcessResult";
import { techniqueDescriptions, techniqueOptions } from "../../lib/options";
import { memoryExamples, type MemoryExample } from "../../lib/examples";

type MemoryRequestFormValues = z.infer<typeof MemoryRequestFormSchema>;

const STORAGE_KEY = "learning.memory-helper.process.v1";
// The inputs behind the saved result, kept apart from the form so a reload still labels a saved set correctly.
const GENERATED_FROM_KEY = "learning.memory-helper.generated-from.v1";
const TOPIC_MAX = 2000;

function readGeneratedFrom(key: string): MemoryRequestFormValues | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = MemoryRequestFormSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function writeGeneratedFrom(key: string, values: MemoryRequestFormValues | null) {
  try {
    if (values) window.localStorage.setItem(key, JSON.stringify(values));
    else window.localStorage.removeItem(key);
  } catch {
    // Storage blocked or full: the saved set falls back to the current form values.
  }
}

// The saved set made from the current result. Progress is kept on that set, so this links them.
const SAVED_SET_KEY = "learning.memory-helper.saved-set.v1";

function readSavedSetId(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeSavedSetId(key: string, id: string | null) {
  try {
    if (id) window.localStorage.setItem(key, id);
    else window.localStorage.removeItem(key);
  } catch {
    // Storage blocked or full: the saved link is lost on reload, the set itself is kept.
  }
}

const DEFAULTS: MemoryRequestFormValues = {
  topic: "Photosynthesis produces glucose from CO2, water, and sunlight",
  technique: "Best Fit",
};

// Adopted design (design-lab, 2026-12-30). Differs on purpose: two example buttons under the form fill it and run it (one tap to a first result); the hooks have a "Test myself"
// toggle that hides them for recall practice; a finished plan links to its saved set for testing.
export function MemoryHelperPage() {
  const subjectKey = useSubjectStorageKey();
  const generatedFromKey = subjectKey(GENERATED_FROM_KEY);
  const savedSetKey = subjectKey(SAVED_SET_KEY);
  const persisted = usePersistedForm<MemoryRequestFormValues, MemoryResponse>({
    schema: MemoryRequestFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  // The inputs that produced the current result, so a saved set is labelled correctly
  // even if the form is edited afterwards or the page is reloaded. Only a successful run
  // commits them, so a failed run never relabels the previous result.
  const [generatedFrom, setGeneratedFrom] = useState<MemoryRequestFormValues | null>(null);
  // Id of the saved set for the current result. A new result has no saved set yet.
  const [savedSetId, setSavedSetId] = useState<string | null>(null);
  const [progressError, setProgressError] = useState<string | null>(null);
  const commitGeneratedFrom = (values: MemoryRequestFormValues | null) => {
    setGeneratedFrom(values);
    writeGeneratedFrom(generatedFromKey, values);
    setSavedSetId(null);
    writeSavedSetId(savedSetKey, null);
    setProgressError(null);
  };

  const tool = useToolRequest<MemoryRequestFormValues, MemoryResponse>({
    run: async (values) => {
      const data = unwrap(await memoryProcessAction(values));
      commitGeneratedFrom(values);
      return data;
    },
    onSuccess: persisted.setResult,
  });

  useEffect(() => {
    const stored = readGeneratedFrom(generatedFromKey);
    if (stored) startTransition(() => setGeneratedFrom(stored));
    const storedSetId = readSavedSetId(savedSetKey);
    if (storedSetId) startTransition(() => setSavedSetId(storedSetId));
  }, [generatedFromKey, savedSetKey]);

  // Opening the page with a saved result: take the done steps from the saved set, which is
  // the source of truth (the revision page may have changed them since).
  const setPersistedResult = persisted.setResult;
  useEffect(() => {
    const storedId = readSavedSetId(savedSetKey);
    if (!storedId) return;
    let cancelled = false;
    getMemorySetAction(storedId)
      .then(({ set }) => {
        if (cancelled) return;
        if (!set) {
          writeSavedSetId(savedSetKey, null);
          setSavedSetId(null);
          return;
        }
        setSavedSetId(set.id);
        const done = set.completed_steps ?? [];
        setPersistedResult((previous) => (previous ? { ...previous, completed_steps: done } : previous));
      })
      .catch(() => {
        // Could not reach the saved set now. The local progress is shown until the next load.
      });
    return () => {
      cancelled = true;
    };
  }, [savedSetKey, setPersistedResult]);

  const errors = persisted.form.formState.errors;
  // persisted.result is updated on every success and by step progress, so it takes precedence over tool.data.
  const result = persisted.result ?? tool.data;
  const topic = persisted.form.watch("topic") ?? "";
  const technique = persisted.form.watch("technique") ?? "";

  // Progress changes the result object, so the save button is keyed on the content without progress.
  // That keeps its "Saved" state after a tick. Progress is sent with the set separately.
  const saveKey = result ? JSON.stringify({ ...result, completed_steps: undefined }) : "";
  const resultToSave = useMemo(() => (saveKey ? (JSON.parse(saveKey) as MemoryResponse) : null), [saveKey]);

  const applyProgress = (done: number[]) => {
    setPersistedResult((previous) => (previous ? { ...previous, completed_steps: done } : previous));
  };

  const toggleStep = (index: number) => {
    if (!result) return;
    const previousDone = result.completed_steps ?? [];
    const done = new Set(previousDone);
    if (done.has(index)) done.delete(index);
    else done.add(index);
    const nextDone = [...done].sort((a, b) => a - b);
    applyProgress(nextDone);
    // Before the result is saved, progress stays local and is sent with the set on save.
    if (!savedSetId) return;
    setProgressError(null);
    setMemorySetProgressAction(savedSetId, nextDone).then(unwrap).catch((err: unknown) => {
      applyProgress(previousDone);
      setProgressError(err instanceof Error ? err.message : "Could not save your progress. Please try again.");
    });
  };

  const submit = (values: MemoryRequestFormValues) => {
    tool.execute(values);
  };

  // An example fills both fields, so the form shows what was run, then starts the run.
  const runExample = (example: MemoryExample) => {
    persisted.form.setValue("topic", example.values.topic, { shouldDirty: true, shouldValidate: true });
    persisted.form.setValue("technique", example.values.technique, { shouldDirty: true });
    submit(example.values);
  };
  // Typed text is kept: an example that would replace it asks once more first (two-tap, as elsewhere).
  const [pendingExample, setPendingExample] = useState<MemoryExample | null>(null);
  const tryExample = (example: MemoryExample) => {
    const typed = topic.trim();
    const wouldReplace = typed !== "" && typed !== DEFAULTS.topic.trim() && typed !== example.values.topic;
    if (wouldReplace) {
      setPendingExample(example);
      return;
    }
    runExample(example);
  };
  const confirmExample = () => {
    if (!pendingExample) return;
    const example = pendingExample;
    setPendingExample(null);
    runExample(example);
  };

  // Reset and clear must also drop the on-screen result from this run, not only the saved one.
  const resetDraft = () => {
    tool.reset();
    persisted.resetDraft();
    commitGeneratedFrom(null);
  };
  const clearDraft = () => {
    tool.reset();
    persisted.clearDraft();
    commitGeneratedFrom(null);
  };

  return (
    <ExplainerPageShell
      title="Create mnemonics"
      description="Paste what you must remember. Get a memory hook for each item, then save the set and test yourself later."
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={resetDraft}
          onClear={clearDraft}
          disabled={tool.isPending}
          confirmReset
        />
      }
      busy={tool.isPending}
      busyLabel="Building memory hooks…"
      hasResult={Boolean(result)}
      form={
        // Fields scroll clear of the sticky submit bar on desktop (WCAG 2.4.11).
        <form onSubmit={persisted.form.handleSubmit(submit)} className="space-y-4 [&_[role=combobox]]:scroll-mb-32 [&_textarea]:scroll-mb-32">
          <TextareaField
            label="Facts or Data to Memorize"
            htmlFor="topic"
            maxLength={TOPIC_MAX}
            placeholder="Paste the facts, terms, or list you need to remember…"
            hint={`At least 5 characters. ${topic.trim().length}/${TOPIC_MAX}`}
            disabled={tool.isPending}
            {...persisted.form.register("topic")}
            error={errors.topic?.message}
          />
          <SelectField
            label="Mnemonic Technique"
            name="technique"
            htmlFor="technique"
            control={persisted.form.control}
            options={techniqueOptions}
            hint={techniqueDescriptions[technique]}
            disabled={tool.isPending}
            error={errors.technique?.message}
          />
          <p className="text-sm text-muted-foreground sm:text-xs">
            Your text is sent to the AI model set up for your account to create these mnemonics.
          </p>
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel="Create Mnemonics"
            submitPendingLabel="Building memory hooks…"
          />
          {/* On phones the result page is hidden until there is a result, so the examples live on the form. */}
          {!result && (
            <div className="space-y-2 border-t border-border pt-4">
              {pendingExample ? (
                <div className="space-y-2">
                  <p className="text-sm">Replace your text with the “{pendingExample.label}” example?</p>
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" onClick={confirmExample} disabled={tool.isPending}>
                      Replace and create
                    </Button>
                    <Button type="button" variant="outline" onClick={() => setPendingExample(null)}>
                      Keep my text
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="text-sm font-medium">Or try an example</p>
                  <div className="flex flex-wrap gap-2">
                    {memoryExamples.map((example) => (
                      <Button key={example.label} type="button" variant="outline" disabled={tool.isPending} onClick={() => tryExample(example)}>
                        {example.label}
                      </Button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </form>
      }
      result={
        result ? (
          <div className="space-y-3 max-md:flex max-md:flex-col max-md:gap-3 max-md:space-y-0">
            {progressError && (
              <p role="alert" className="flex items-center gap-1.5 text-sm text-destructive">
                <AlertTriangle className="h-4 w-4" aria-hidden />
                {progressError}
              </p>
            )}
            {/* Phones: saving is the next step, so it is pinned at the bottom within thumb reach. */}
            <div className="max-md:sticky max-md:bottom-0 max-md:z-10 max-md:-mx-4 max-md:border-t max-md:border-border max-md:bg-background max-md:px-4 max-md:pt-3 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:max-md:-mx-6 sm:max-md:px-6 max-md:order-last">
              <SaveSetButton
                topic={generatedFrom?.topic ?? topic}
                technique={generatedFrom?.technique ?? technique}
                result={resultToSave ?? result}
                completedSteps={result.completed_steps}
                savedId={savedSetId}
                onSaved={(id) => {
                  setSavedSetId(id);
                  writeSavedSetId(savedSetKey, id);
                }}
              />
            </div>
            <MemoryProcessResult
              result={result}
              setName={generatedFrom?.topic ?? topic}
              busy={tool.isPending}
              onRegenerate={() => void persisted.form.handleSubmit(submit)()}
              onToggleStep={toggleStep}
              savedId={savedSetId}
            />
          </div>
        ) : (
          <EmptyState icon={Brain} title="No mnemonics yet">
            <p>Paste some facts and generate to see memory hooks and a retention plan.</p>
          </EmptyState>
        )
      }
    />
  );
}
