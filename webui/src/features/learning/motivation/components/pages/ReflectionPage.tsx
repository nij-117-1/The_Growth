// src/features/learning/motivation/components/pages/ReflectionPage.tsx
/**
 * Reflection Journal tool page. Prefilled, localStorage-persisted form wired to
 * the reflect Server Action with full loading/error UX.
 */
"use client";

import { useCallback } from "react";
import type { z } from "zod";
import { NotebookPen } from "lucide-react";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyState } from "@/features/common/components/states";
import {
  CustomSelectField,
  InputField,
  TextareaField,
} from "@/features/learning/explainer/components/fields";
import { moodOptions } from "../../lib/options";
import { ReflectionFormSchema, ReflectionResponseSchema, type ReflectionResponse } from "../../types";
import { reflectionAction } from "../../actions/reflect";
import { unwrap } from "../../lib/outcome";
import { ReflectionResult } from "../results/ReflectionResult";
import { summariseReflection, type HistoryEntry } from "../../lib/history";
import { useResultHistory } from "../../hooks/useResultHistory";
import { MotivationHistory } from "../MotivationHistory";

type ReflectionFormValues = z.infer<typeof ReflectionFormSchema>;

const STORAGE_KEY = "learning.motivation.reflect.v1";
const HISTORY_KEY = "learning.motivation.reflect.history.v1";

const DEFAULTS: ReflectionFormValues = {
  current_mood: "Anxious about work",
  goal_alignment: "",
  recent_patterns: "",
};

async function runReflection(values: ReflectionFormValues): Promise<ReflectionResponse> {
  return unwrap(await reflectionAction(values));
}

export function ReflectionPage() {
  const persisted = usePersistedForm<ReflectionFormValues, ReflectionResponse>({
    schema: ReflectionFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const { setResult } = persisted;
  const history = useResultHistory(HISTORY_KEY, ReflectionResponseSchema);
  const { record, update } = history;
  const handleSuccess = useCallback(
    (next: ReflectionResponse) => {
      setResult(next);
      record(next);
    },
    [setResult, record]
  );
  const tool = useToolRequest<ReflectionFormValues, ReflectionResponse>({
    run: runReflection,
    onSuccess: handleSuccess,
  });

  // Showing a saved set: clear the last live run so the saved one is what the page shows.
  function showFromHistory(entry: HistoryEntry<ReflectionResponse>) {
    tool.reset();
    setResult(entry.result);
  }

  const errors = persisted.form.formState.errors;
  const result = persisted.result;

  function writeAnswer(index: number, text: string) {
    if (!result) return;
    const answers = result.prompts.map((_, i) => (i === index ? text : (result.answers?.[i] ?? "")));
    const next: ReflectionResponse = { ...result, answers };
    setResult(next);
    update(
      (saved) => saved.perspective_shift === result.perspective_shift && saved.prompts.join("\n") === result.prompts.join("\n"),
      next,
    );
  }

  return (
    <ExplainerPageShell
      title="Reflection Journal"
      description="Turn a vague mood into clear thinking: answer three questions made for where you are now."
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
      busyLabel="Reflecting…"
      hasResult={Boolean(result)}
      form={
        <form onSubmit={persisted.form.handleSubmit(tool.execute)} className="space-y-4">
          <CustomSelectField
            label="Current Mood"
            name="current_mood"
            htmlFor="current_mood"
            control={persisted.form.control}
            options={moodOptions}
            disabled={tool.isPending}
            error={errors.current_mood?.message}
            hint="Pick the closest match, or choose Other / Custom to describe it."
            customPlaceholder="e.g. Anxious about work."
          />
          <InputField
            label="Goal or Value to Focus On"
            htmlFor="goal_alignment"
            placeholder="e.g. Creative independence"
            disabled={tool.isPending}
            {...persisted.form.register("goal_alignment")}
            error={errors.goal_alignment?.message}
          />
          <OptionalFields>
            <TextareaField
              label="Recent Patterns (optional)"
              htmlFor="recent_patterns"
              placeholder="Mood or progress trends from the past week…"
              disabled={tool.isPending}
              {...persisted.form.register("recent_patterns")}
              error={errors.recent_patterns?.message}
            />
          </OptionalFields>
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel="Get my questions"
            submitPendingLabel="Reflecting…"
            note="Your mood, goal and patterns go to the AI model for your account. What you write under the questions does not."
          />
        </form>
      }
      result={
        <div className="space-y-4">
          {result ? (
            <ReflectionResult
              result={result}
              onAnswer={writeAnswer}
              onRegenerate={() => void persisted.form.handleSubmit(tool.execute)()}
            />
          ) : (
            <EmptyState icon={NotebookPen} title="No prompts yet">
              <p>
                Pick your mood and name what you care about. For example, “Anxious about work” with “Creative
                independence” gives three questions, such as “What is one fear you can name today?”. You write your
                answers right under them.
              </p>
            </EmptyState>
          )}
          <MotivationHistory
            title="Reflection history"
            entries={history.entries}
            summarise={summariseReflection}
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
