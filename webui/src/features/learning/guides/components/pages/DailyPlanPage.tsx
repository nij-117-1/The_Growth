// src/features/learning/guides/components/pages/DailyPlanPage.tsx
/**
 * Daily Study Plan tool page. Prefilled, localStorage-persisted form wired to
 * the daily-plan Server Action with full loading/error UX.
 */
"use client";

import type { z } from "zod";
import { CalendarDays } from "lucide-react";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import {
  InputField,
  SelectField,
  TextareaField,
} from "@/features/learning/explainer/components/fields";
import { DailyPlannerFormSchema, type DailyPlannerResponse } from "../../types";
import { RANDOM_CHOICE } from "@/lib/random-choice";
import { unwrapResult } from "../../lib/result";
import { dailyPlanAction } from "../../actions/daily-plan";
import { DailyPlanResult } from "../results/DailyPlanResult";
import {
  dailyMinutesOptions,
  dailyPlanLevelOptions,
  learningFocusOptions,
  targetMasteryOptions,
} from "../../lib/options";

type DailyPlannerFormValues = z.infer<typeof DailyPlannerFormSchema>;

const run = async (values: DailyPlannerFormValues) => unwrapResult(await dailyPlanAction(values));

const STORAGE_KEY = "learning.guides.daily-plan.v1";

const DEFAULTS: DailyPlannerFormValues = {
  master_topic: "",
  subtopic_preference: "",
  user_level: "intermediate",
  target_mastery: "competency",
  existing_knowledge: "",
  learning_focus: RANDOM_CHOICE,
  history: "",
  minutes_available: "60",
};

export function DailyPlanPage() {
  const persisted = usePersistedForm<DailyPlannerFormValues, DailyPlannerResponse>({
    schema: DailyPlannerFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const tool = useToolRequest<DailyPlannerFormValues, DailyPlannerResponse>({
    run: run,
    onSuccess: persisted.setResult,
  });

  const errors = persisted.form.formState.errors;
  const result = tool.data ?? persisted.result;

  /** Carries today's plan into the history field, so the next plan continues from it. */
  function planNextSession() {
    if (!result) return;
    const done = `Last session: ${result.learning_objective}\n${result.structured_roadmap.join("\n")}`;
    persisted.form.setValue("history", done.slice(0, 2000), { shouldDirty: true });
    persisted.form.setValue("subtopic_preference", "");
    void persisted.form.handleSubmit(tool.execute)();
  }

  return (
    <ExplainerPageShell
      title="Daily Study Plan"
      description="Plan one study session: timed steps that fit the time you have today, what you are still missing, and one exercise to prove it."
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={persisted.resetDraft}
          onClear={persisted.clearDraft}
          disabled={tool.isPending}
        />
      }
      busy={tool.isPending}
      onStop={tool.cancel}
      busyLabel="Planning your day…"
      hasResult={Boolean(result)}
      form={
        <form onSubmit={persisted.form.handleSubmit(tool.execute)} className="space-y-4">
          <InputField
            label="Master Topic"
            htmlFor="master_topic"
            placeholder="e.g. React component design"
            disabled={tool.isPending}
            {...persisted.form.register("master_topic")}
            error={errors.master_topic?.message}
          />
          <SelectField
            label="Time today"
            name="minutes_available"
            htmlFor="minutes_available"
            control={persisted.form.control}
            options={dailyMinutesOptions}
            disabled={tool.isPending}
            error={errors.minutes_available?.message}
          />
          <SelectField
            label="Your Level"
            name="user_level"
            htmlFor="user_level"
            control={persisted.form.control}
            options={dailyPlanLevelOptions}
            disabled={tool.isPending}
            error={errors.user_level?.message}
          />
          <SelectField
            label="Target Mastery"
            name="target_mastery"
            htmlFor="target_mastery"
            control={persisted.form.control}
            options={targetMasteryOptions}
            disabled={tool.isPending}
            error={errors.target_mastery?.message}
          />
          <TextareaField
            label="What You Already Know (optional)"
            htmlFor="existing_knowledge"
            placeholder="Optional. Leave blank and your level above will be used."
            disabled={tool.isPending}
            {...persisted.form.register("existing_knowledge")}
            error={errors.existing_knowledge?.message}
          />
          <SelectField
            label="Learning Focus"
            name="learning_focus"
            htmlFor="learning_focus"
            control={persisted.form.control}
            options={learningFocusOptions}
            disabled={tool.isPending}
            error={errors.learning_focus?.message}
          />
          <OptionalFields>
            <InputField
              label="Subtopic Preference (optional)"
              htmlFor="subtopic_preference"
              placeholder="e.g. Compound components"
              disabled={tool.isPending}
              {...persisted.form.register("subtopic_preference")}
              error={errors.subtopic_preference?.message}
            />
            <TextareaField
              label="Previous Session Context (optional)"
              htmlFor="history"
              placeholder="Context from your last study session…"
              disabled={tool.isPending}
              {...persisted.form.register("history")}
              error={errors.history?.message}
            />
          </OptionalFields>
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            note="Your entries are sent to an AI model."
            submitLabel="Generate Daily Plan"
            submitPendingLabel="Planning your day…"
          />
        </form>
      }
      result={
        result ? (
          <DailyPlanResult
            result={result}
            busy={tool.isPending}
            onRegenerate={() => void persisted.form.handleSubmit(tool.execute)()}
            onNext={planNextSession}
          />
        ) : (
          <EmptyResult
            icon={CalendarDays}
            title="No plan yet"
            description='Try the topic "React component design" with 1 hour available.'
          />
        )
      }
    />
  );
}
