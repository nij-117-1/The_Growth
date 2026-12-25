// src/features/practice/grader/components/pages/GraderPage.tsx
/**
 * Performance Grader page. The user gives a question and their answer (text and/or image) and gets a
 * score, the one thing to fix first, and a stronger answer. Goal, situation and level are optional.
 */
"use client";

import { useState } from "react";
import { useWatch } from "react-hook-form";
import { Gauge } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { CustomSelectField, InputField, TextareaField } from "@/features/learning/explainer/components/fields";
import type { FieldOption } from "@/features/learning/explainer/components/fields";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { FileUploadField } from "@/features/tools/components/FileUploadField";
import { unwrapAction } from "@/lib/action-result";
import { evaluateSubmissionAction } from "../../actions/evaluate";
import { GraderFormSchema, type GraderFormValues, type GradingResponse } from "../../types";
import { GraderFeedback } from "../results/GraderFeedback";

const STORAGE_KEY = "practice.grader.v1";
// Same limit as the server action; checked here so a too-large file fails before upload.
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

function imageProblem(next: File): string | null {
  if (!next.type.startsWith("image/")) return "That file is not an image. Choose a PNG, JPG, or WEBP image.";
  if (next.size > MAX_IMAGE_BYTES) return "That image is over 8 MB, so it was not added. Choose a smaller image.";
  return null;
}

const expectedLevelOptions: FieldOption[] = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "expert", label: "Expert" },
];

const DEFAULTS: GraderFormValues = {
  scenario: "",
  question_asked: "",
  target_objective: "",
  expected_level: "intermediate",
  user_answer_text: "",
};

const EXAMPLE: GraderFormValues = {
  scenario: "A customer is angry that their order arrived late.",
  question_asked: "How would you de-escalate this situation?",
  target_objective: "Calm the customer and offer a resolution",
  expected_level: "intermediate",
  user_answer_text: "I would listen and offer a refund.",
};

/** What is kept in the draft: the grade, plus what is needed to compare the next attempt with it. */
type SavedGrade = GradingResponse & { graded_question?: string; previous_score?: number };

export function GraderPage() {
  const persisted = usePersistedForm<GraderFormValues, SavedGrade>({
    schema: GraderFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  // "Nothing to grade". Shown on the answer box.
  const [inputError, setInputError] = useState<string | null>(null);

  const tool = useToolRequest<{ values: GraderFormValues; file: File | null }, GradingResponse>({
    run: async ({ values, file: image }) =>
      unwrapAction(await evaluateSubmissionAction({ ...values, image })),
    onSuccess: (grade, { values }) =>
      persisted.setResult((previous) => ({
        ...grade,
        graded_question: values.question_asked,
        previous_score: previous?.graded_question === values.question_asked ? previous.score : undefined,
      })),
  });

  const errors = persisted.form.formState.errors;
  const result = persisted.result;
  const [question, answer, level, goal, situation] = useWatch({
    control: persisted.form.control,
    name: ["question_asked", "user_answer_text", "expected_level", "target_objective", "scenario"],
  });
  const blank = !question && !answer && !goal && !situation;
  const hasOptionError = Boolean(errors.scenario || errors.target_objective || errors.expected_level);

  // Used by the form submit and by "Regenerate" on the result. Regenerate grades the current inputs.
  const grade = persisted.form.handleSubmit((values) => {
    if (!values.user_answer_text.trim() && !file) {
      setInputError("Type your answer, or attach a photo of it below.");
      persisted.form.setFocus("user_answer_text");
      return;
    }
    setInputError(null);
    tool.execute({ values, file });
  });

  const reset = () => {
    persisted.resetDraft();
    setFile(null);
    setFileError(null);
    setInputError(null);
  };

  const fillExample = () => {
    for (const [key, value] of Object.entries(EXAMPLE)) {
      persisted.form.setValue(key as keyof GraderFormValues, value, { shouldDirty: true });
    }
    persisted.form.clearErrors();
    setInputError(null);
  };

  return (
    <ExplainerPageShell
      title="Performance Grader"
      description="Find out how good your answer is, what to fix first, and what a stronger one looks like."
      hasResult={Boolean(result)}
      backLabel="Improve my answer"
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={reset}
          onClear={reset}
          disabled={tool.isPending}
          confirmReset
        />
      }
      busy={tool.isPending}
      busyLabel="Grading your answer…"
      onStop={tool.cancel}
      form={
        <form onSubmit={grade} className="space-y-4" noValidate>
          {blank && (
            <Button type="button" variant="outline" className="h-11 w-full sm:h-11 lg:h-9" onClick={fillExample}>
              Fill in an example
            </Button>
          )}
          <TextareaField
            label="Question or task"
            htmlFor="grader_question"
            className="md:max-lg:text-base"
            placeholder="What were you asked? e.g. How would you de-escalate an angry customer?"
            disabled={tool.isPending}
            {...persisted.form.register("question_asked")}
            error={errors.question_asked?.message}
          />
          <TextareaField
            label="Your answer"
            htmlFor="grader_answer"
            placeholder="Type or paste your answer."
            className="min-h-32 md:max-lg:text-base"
            disabled={tool.isPending}
            {...persisted.form.register("user_answer_text", { onChange: () => setInputError(null) })}
            error={errors.user_answer_text?.message ?? inputError ?? undefined}
          />
          <Disclosure
            title={file ? `Photo attached: ${file.name}` : "Attach a photo of your answer (optional)"}
            defaultOpen={Boolean(fileError)}
          >
            <FileUploadField
              label="Answer image"
              htmlFor="grader_image"
              value={file}
              onChange={(next) => {
                const problem = next ? imageProblem(next) : null;
                setFileError(problem);
                if (problem) return;
                setFile(next);
                if (next) setInputError(null);
              }}
              error={fileError ?? undefined}
              hint="PNG, JPG, or WEBP up to 8 MB: handwriting, a diagram, or a screenshot. Not saved between visits."
              disabled={tool.isPending}
            />
          </Disclosure>
          <Disclosure
            title={
              <>
                Goal, situation and level
                <span className="font-normal text-muted-foreground"> · {level || "intermediate"}</span>
              </>
            }
            defaultOpen={hasOptionError}
          >
            <InputField
              label="What a good answer must achieve (optional)"
              htmlFor="grader_objective"
              className="md:max-lg:h-11 md:max-lg:text-base"
              placeholder="e.g. Calm the customer and offer a resolution"
              disabled={tool.isPending}
              {...persisted.form.register("target_objective")}
              error={errors.target_objective?.message}
            />
            <InputField
              label="Situation (optional)"
              htmlFor="grader_scenario"
              className="md:max-lg:h-11 md:max-lg:text-base"
              placeholder="e.g. A customer's order arrived late"
              disabled={tool.isPending}
              {...persisted.form.register("scenario")}
              error={errors.scenario?.message}
            />
            <CustomSelectField
              label="Expected level"
              name="expected_level"
              htmlFor="grader_level"
              control={persisted.form.control}
              options={expectedLevelOptions}
              disabled={tool.isPending}
              error={errors.expected_level?.message}
              customPlaceholder="e.g. master-level"
            />
          </Disclosure>
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel="Grade my answer"
            submitPendingLabel="Grading…"
            note="Your text and any photo are sent to the AI model set for your account."
          />
        </form>
      }
      result={
        result ? (
          <GraderFeedback
            result={result}
            previousScore={result.previous_score}
            onRegenerate={() => void grade()}
            regenerateDisabled={tool.isPending}
          />
        ) : (
          <EmptyResult
            icon={Gauge}
            title="No grade yet"
            description="Enter a question and your answer. You get a score out of 10, the one thing to fix first, and a stronger answer to compare with."
          />
        )
      }
    />
  );
}
