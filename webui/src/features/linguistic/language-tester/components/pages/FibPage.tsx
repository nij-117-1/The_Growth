// src/features/linguistic/language-tester/components/pages/FibPage.tsx
/**
 * Language Tester (Fill in the Blank) tool page. Prefilled, localStorage-
 * persisted form wired to the fib generate Server Action, rendering an
 * interactive fill-in-the-blank quiz with answer evaluation.
 */
"use client";

import { useMemo } from "react";
import type { z } from "zod";
import { TextCursorInput } from "lucide-react";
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
  SliderField,
} from "@/features/learning/explainer/components/fields";
import { FibFormSchema, type FibResponse } from "../../types";
import { fibGenerateAction } from "../../actions/fib";
import { FibQuiz } from "../quiz/FibQuiz";
import { cefrLevelOptions, personaOptions, scenarioOptions } from "../../lib/options";
import { CustomSelectField } from "@/features/practice/components/fields/CustomSelectField";
import { RANDOM_CHOICE } from "@/lib/random-choice";
import { ToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";

type FibFormValues = z.infer<typeof FibFormSchema>;

const STORAGE_KEY = "linguistic.language-tester.fib.v1";

const DEFAULTS: FibFormValues = {
  target_language: "German",
  level: "A2",
  num_questions: 3,
  scenario: RANDOM_CHOICE,
  user_details: RANDOM_CHOICE,
  seed: "",
};

export function FibPage() {
  const persisted = usePersistedForm<FibFormValues, FibResponse>({
    schema: FibFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const tool = useToolRequest<FibFormValues, FibResponse>({
    run: fibGenerateAction,
    onSuccess: persisted.setResult,
  });

  const errors = persisted.form.formState.errors;
  const result = tool.data ?? persisted.result;
  // Keys the quiz to its result so a new set of sentences starts with empty answers.
  const resultKey = useMemo(() => (result ? JSON.stringify(result) : ""), [result]);

  // Reset and clear must also drop the last run's result, which lives in tool state too.
  const handleReset = () => {
    tool.reset();
    persisted.resetDraft();
  };
  const handleClear = () => {
    tool.reset();
    persisted.clearDraft();
  };

  return (
    <ExplainerPageShell
      title="Fill in the Blank"
      description="Generate sentence-completion questions tuned to your CEFR level and scenario, then get answers evaluated for typos, correctness, and grammar."
      hasResult={Boolean(result)}
      busy={tool.isPending}
      busyLabel="Writing sentences…"
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={handleReset}
          onClear={handleClear}
          disabled={tool.isPending}
        />
      }
      form={
        <form onSubmit={persisted.form.handleSubmit(tool.execute)} className="space-y-4">
          <ToolLanguagePair />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label="Level"
              name="level"
              htmlFor="level"
              control={persisted.form.control}
              options={cefrLevelOptions}
              disabled={tool.isPending}
              error={errors.level?.message}
            />
            <SliderField
              label="Number of Questions"
              name="num_questions"
              htmlFor="num_questions"
              control={persisted.form.control}
              min={1}
              max={10}
              formatValue={(value) => `${value}`}
              disabled={tool.isPending}
            />
          </div>
          <CustomSelectField
            label="Scenario"
            name="scenario"
            htmlFor="scenario"
            control={persisted.form.control}
            options={scenarioOptions}
            disabled={tool.isPending}
            error={errors.scenario?.message}
            hint="Random picks a scenario for you. Choose Other / Custom to type your own."
            customPlaceholder="e.g. At the pharmacy"
          />
          <OptionalFields label="More options (details, seed)">
          <CustomSelectField
            label="User Details"
            name="user_details"
            htmlFor="user_details"
            control={persisted.form.control}
            options={personaOptions}
            disabled={tool.isPending}
            error={errors.user_details?.message}
            hint="Your background, used to make sentences relatable. Random picks one for you."
            customPlaceholder="e.g. A nurse"
          />
          <InputField
            className="h-11 md:h-8"
            label="Seed (Variety)"
            htmlFor="seed"
            placeholder="Leave blank to auto-generate"
            hint="Change this to get different sentences for the same inputs."
            disabled={tool.isPending}
            {...persisted.form.register("seed")}
            error={errors.seed?.message}
          />
          </OptionalFields>
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel="Generate Sentences"
            submitPendingLabel="Writing sentences…"
          />
          <p className="text-xs text-muted-foreground">
            Your language, level, scenario, and persona are sent to the AI model to write the sentences. Each check sends one sentence and your answer to be graded.
          </p>
        </form>
      }
      result={
        result ? (
          <FibQuiz key={resultKey} result={result} />
        ) : (
          <EmptyResult
            icon={TextCursorInput}
            title="No sentences yet"
            description="Pick a language, level, and scenario, for example German at A2 at the pharmacy, then generate sentences."
          />
        )
      }
    />
  );
}
