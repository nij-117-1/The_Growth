// src/features/linguistic/language-tester/components/pages/LanguageTesterPage.tsx
/**
 * Language Tester (MCQ Assessment) tool page. Prefilled, localStorage-persisted
 * form wired to the assessment generate Server Action, rendering an interactive
 * multiple-choice quiz.
 */
"use client";

import { useMemo } from "react";
import type { z } from "zod";
import { ListChecks } from "lucide-react";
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
  TextareaField,
} from "@/features/learning/explainer/components/fields";
import { AssessmentFormSchema, type AssessmentResponse } from "../../types";
import { assessmentGenerateAction } from "../../actions/assessment";
import { AssessmentQuiz } from "../quiz/AssessmentQuiz";
import { cefrLevelOptions, personaOptions, scenarioOptions } from "../../lib/options";
import { CustomSelectField } from "@/features/practice/components/fields/CustomSelectField";
import { RANDOM_CHOICE } from "@/lib/random-choice";
import { ToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";

type AssessmentFormValues = z.infer<typeof AssessmentFormSchema>;

const STORAGE_KEY = "linguistic.language-tester.assessment.v1";

const DEFAULTS: AssessmentFormValues = {
  target_language: "Spanish",
  native_language: "English",
  level: "B1",
  num_questions: 5,
  scenario: RANDOM_CHOICE,
  user_details: RANDOM_CHOICE,
  seed: "",
  custom_instructions: "",
};

export function LanguageTesterPage() {
  const persisted = usePersistedForm<AssessmentFormValues, AssessmentResponse>({
    schema: AssessmentFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const tool = useToolRequest<AssessmentFormValues, AssessmentResponse>({
    run: assessmentGenerateAction,
    onSuccess: persisted.setResult,
  });

  const errors = persisted.form.formState.errors;
  const result = tool.data ?? persisted.result;
  // Keys the quiz to its result so a new assessment starts with fresh answers.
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
      title="Language Tester"
      description="Generate a personalized multiple-choice assessment tuned to your CEFR level, scenario, and persona."
      hasResult={Boolean(result)}
      busy={tool.isPending}
      busyLabel="Writing your questions…"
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
            customPlaceholder="e.g. Booking a hotel room"
          />
          <OptionalFields label="More options (details, instructions, seed)">
          <CustomSelectField
            label="User Details"
            name="user_details"
            htmlFor="user_details"
            control={persisted.form.control}
            options={personaOptions}
            disabled={tool.isPending}
            error={errors.user_details?.message}
            hint="Persona info used to personalize the questions. Random picks one for you."
            customPlaceholder="e.g. A business traveler"
          />
          <TextareaField
            label="Custom Instructions"
            htmlFor="custom_instructions"
            placeholder="Optional — e.g. only use past tense…"
            hint="Optional. Specific focus for the questions."
            disabled={tool.isPending}
            {...persisted.form.register("custom_instructions")}
            error={errors.custom_instructions?.message}
          />
          <InputField
            className="h-11 md:h-8"
            label="Seed (Variety)"
            htmlFor="seed"
            placeholder="Leave blank to auto-generate"
            hint="Change this to get a different test for the same inputs."
            disabled={tool.isPending}
            {...persisted.form.register("seed")}
            error={errors.seed?.message}
          />
          </OptionalFields>
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel="Generate Assessment"
            submitPendingLabel="Writing your questions…"
          />
          <p className="text-xs text-muted-foreground">
            Your language pair, level, scenario, and persona are sent to the AI model to write the questions.
          </p>
        </form>
      }
      result={
        result ? (
          <AssessmentQuiz key={resultKey} result={result} />
        ) : (
          <EmptyResult
            icon={ListChecks}
            title="No assessment yet"
            description="Pick a language and level, for example Spanish at B1 in “Booking a hotel room”, then generate 5 questions."
          />
        )
      }
    />
  );
}
