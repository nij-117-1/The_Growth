// src/features/practice/grader/components/pages/GraderPage.tsx
/**
 * Performance Grader page. Describes the task, expected level and the user's
 * answer (text and/or image) and grades it against the target objective.
 */
"use client";

import { useState } from "react";
import { Gauge } from "lucide-react";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { CustomSelectField, InputField, TextareaField } from "@/features/learning/explainer/components/fields";
import type { FieldOption } from "@/features/learning/explainer/components/fields";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { FileUploadField } from "@/features/tools/components/FileUploadField";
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
  scenario: "Handle a difficult customer complaint",
  question_asked: "How would you de-escalate this situation?",
  target_objective: "Calm the customer and offer a resolution",
  expected_level: "intermediate",
  user_answer_text: "I would listen actively and offer a refund.",
};

export function GraderPage() {
  const persisted = usePersistedForm<GraderFormValues, GradingResponse>({
    schema: GraderFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  // Form-level error ("nothing to grade"). Shown next to the submit button, where the user is looking.
  const [inputError, setInputError] = useState<string | null>(null);

  const tool = useToolRequest<{ values: GraderFormValues; file: File | null }, GradingResponse>({
    run: ({ values, file: image }) =>
      evaluateSubmissionAction({ ...values, image }),
    onSuccess: persisted.setResult,
  });

  const errors = persisted.form.formState.errors;
  const result = tool.data ?? persisted.result;

  // Used by the form submit and by "Regenerate" on the result. Regenerate grades the current inputs.
  const grade = persisted.form.handleSubmit((values) => {
    if (!values.user_answer_text.trim() && !file) {
      setInputError("Add an answer in the text box, or attach an image, to grade.");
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

  return (
    <ExplainerPageShell
      title="Performance Grader"
      description="Grade your answer — text, image, or both — against a target objective and see where you stand."
      hasResult={Boolean(result)}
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
        <form onSubmit={grade} className="space-y-4">
          <InputField
            label="Scenario"
            htmlFor="grader_scenario"
            placeholder="e.g. Handle a difficult customer complaint"
            disabled={tool.isPending}
            {...persisted.form.register("scenario")}
            error={errors.scenario?.message}
          />
          <TextareaField
            label="Question Asked"
            htmlFor="grader_question"
            placeholder="The exact question the user is answering."
            disabled={tool.isPending}
            {...persisted.form.register("question_asked")}
            error={errors.question_asked?.message}
          />
          <InputField
            label="Target Objective"
            htmlFor="grader_objective"
            placeholder="e.g. Calm the customer and offer a resolution"
            disabled={tool.isPending}
            {...persisted.form.register("target_objective")}
            error={errors.target_objective?.message}
          />
          <CustomSelectField
            label="Expected Level"
            name="expected_level"
            htmlFor="grader_level"
            control={persisted.form.control}
            options={expectedLevelOptions}
            disabled={tool.isPending}
            error={errors.expected_level?.message}
            customPlaceholder="e.g. master-level"
          />
          <TextareaField
            label="Your Answer (optional if you attach an image)"
            htmlFor="grader_answer"
            placeholder="Paste your written answer here."
            disabled={tool.isPending}
            {...persisted.form.register("user_answer_text")}
            error={errors.user_answer_text?.message}
          />
          <FileUploadField
            label="Answer Image (optional)"
            htmlFor="grader_image"
            value={file}
            onChange={(next) => {
              const problem = next ? imageProblem(next) : null;
              if (problem) {
                setFileError(problem);
                return;
              }
              setFile(next);
              if (next) setFileError(null);
            }}
            error={fileError ?? undefined}
            hint="PNG, JPG, or WEBP — a handwritten answer, diagram, or screenshot."
            disabled={tool.isPending}
          />
          <FormActions
            isPending={tool.isPending}
            error={inputError ?? tool.error}
            submitLabel="Grade my answer"
            submitPendingLabel="Grading…"
            note="AI-generated. Your scenario, question, objective, written answer, and any image are sent to the AI model configured for your account."
          />
        </form>
      }
      result={
        result ? (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              AI-generated. Check the grade against the objective before you rely on it.
            </p>
            <GraderFeedback
              result={result}
              onRegenerate={() => void grade()}
              regenerateDisabled={tool.isPending}
            />
          </div>
        ) : (
          <EmptyResult
            icon={Gauge}
            title="No grade yet"
            description="Describe the task, add your answer, and the grader will score it out of 10."
          />
        )
      }
    />
  );
}
