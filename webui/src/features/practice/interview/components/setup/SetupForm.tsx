// src/features/practice/interview/components/setup/SetupForm.tsx
/**
 * Setup for a new interview: the job and the candidate's background up front, everything with a good
 * default under "More options". The draft lives in useSetupDraft so the header can reset it.
 */
"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { InputField, SelectField, TextareaField } from "@/features/learning/explainer/components/fields";
import type { UsePersistedFormResult } from "@/features/learning/explainer/hooks/usePersistedForm";
import type { InterviewSetupValues } from "../../types";
import type { CvPrefill } from "../../lib/cv-prefill";
import { positionLevelOptions, questionTypeOptions, roundOptions } from "../../lib/options";

interface SetupFormProps {
  persisted: UsePersistedFormResult<InterviewSetupValues, null>;
  isPending: boolean;
  error: string | null;
  /** True while a session is running: submitting restarts the interview. */
  hasSession?: boolean;
  /** True after the first press to replace a running interview; the next press replaces it. */
  replaceArmed?: boolean;
  /** The CV Builder's name and background, when the CV has any. Offered as a one-press fill. */
  cv?: CvPrefill | null;
  onStart: (values: InterviewSetupValues) => void;
}

/** Fields inside "More options". An error on one of them opens the section. */
const MORE_FIELDS = [
  "candidate_name",
  "position_company",
  "position_skills",
  "interviewer_role",
  "interview_round",
  "interview_format",
  "max_questions",
  "duration_minutes",
] as const;

export function SetupForm({ persisted, isPending, error, hasSession, replaceArmed, cv, onStart }: SetupFormProps) {
  const { register, control, handleSubmit, formState, getValues, setValue } = persisted.form;
  const errors = formState.errors;
  const [moreOpen, setMoreOpen] = useState(false);
  const moreHasError = MORE_FIELDS.some((name) => errors[name]);

  /** Fills the background from the CV. The name is only filled when it is empty, so typed input is kept. */
  const useCv = () => {
    if (!cv) return;
    const options = { shouldDirty: true, shouldValidate: true };
    setValue("candidate_experience", cv.experience, options);
    if (!getValues("candidate_name").trim() && cv.name) setValue("candidate_name", cv.name, options);
  };

  return (
    <form onSubmit={handleSubmit(onStart)} className="space-y-4" noValidate>
      <InputField
        className="md:max-lg:h-11"
        label="Job you are interviewing for"
        htmlFor="interview_role"
        placeholder="e.g. Senior Backend Engineer"
        disabled={isPending}
        {...register("position_role")}
        error={errors.position_role?.message}
      />
      <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2">
        <SelectField
          label="Level"
          name="position_level"
          htmlFor="interview_level"
          control={control}
          options={positionLevelOptions}
          error={errors.position_level?.message}
          disabled={isPending}
        />
        <SelectField
          label="Interview type"
          name="interview_type"
          htmlFor="interview_type"
          control={control}
          options={questionTypeOptions}
          disabled={isPending}
        />
      </div>
      <TextareaField
        label="Your experience"
        htmlFor="interview_experience"
        placeholder="e.g. 3 years backend, led a payments migration"
        disabled={isPending}
        {...register("candidate_experience")}
        error={errors.candidate_experience?.message}
      />
      {cv ? (
        <div className="-mt-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">Summary and experience from your CV Builder. An AI model receives them too.</p>
          <Button type="button" variant="outline" size="sm" className="h-11 max-sm:w-full sm:h-11 lg:h-8" disabled={isPending} onClick={useCv}>
            Use my CV
          </Button>
        </div>
      ) : null}
      <InputField
        className="md:max-lg:h-11"
        label="Your skills"
        htmlFor="interview_skills"
        hint="Comma-separated"
        placeholder="e.g. Python, AWS, Kafka"
        disabled={isPending}
        {...register("candidate_skills")}
        error={errors.candidate_skills?.message}
      />
      <TextareaField
        label="Job description (optional)"
        htmlFor="interview_jd"
        placeholder="Paste the advert to get questions about this exact job"
        disabled={isPending}
        {...register("job_description")}
        error={errors.job_description?.message}
      />

      <details
        className="group rounded-lg border border-border"
        open={moreOpen || moreHasError}
        onToggle={(event) => setMoreOpen(event.currentTarget.open)}
      >
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-lg px-3 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
          More options
          <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <div className="space-y-4 border-t border-border p-3">
          <div className="grid grid-cols-2 gap-3">
            <InputField
              className="md:max-lg:h-11"
              label="Questions"
              htmlFor="interview_max_questions"
              type="number"
              inputMode="numeric"
              min={1}
              max={50}
              disabled={isPending}
              {...register("max_questions", { valueAsNumber: true })}
              error={errors.max_questions?.message}
            />
            <InputField
              className="md:max-lg:h-11"
              label="Minutes"
              htmlFor="interview_duration"
              type="number"
              inputMode="numeric"
              min={5}
              max={480}
              disabled={isPending}
              {...register("duration_minutes", { valueAsNumber: true })}
              error={errors.duration_minutes?.message}
            />
          </div>
          <SelectField
            label="Round"
            name="interview_round"
            htmlFor="interview_round"
            control={control}
            options={roundOptions}
            disabled={isPending}
          />
          <InputField
            className="md:max-lg:h-11"
            label="Interviewer"
            htmlFor="interviewer_role"
            placeholder="e.g. Tech Lead"
            disabled={isPending}
            {...register("interviewer_role")}
            error={errors.interviewer_role?.message}
          />
          <InputField
            className="md:max-lg:h-11"
            label="Company (optional)"
            htmlFor="interview_company"
            disabled={isPending}
            {...register("position_company")}
          />
          <InputField
            className="md:max-lg:h-11"
            label="Skills the job requires (optional)"
            htmlFor="interview_position_skills"
            hint="Comma-separated"
            disabled={isPending}
            {...register("position_skills")}
          />
          <InputField
            className="md:max-lg:h-11"
            label="Candidate name (optional)"
            htmlFor="interview_name"
            disabled={isPending}
            {...register("candidate_name")}
            error={errors.candidate_name?.message}
          />
        </div>
      </details>

      {hasSession ? (
        <p role="status" className="rounded-lg border border-border bg-muted/50 p-3 text-sm">
          {replaceArmed
            ? "Press the button again to replace the interview in progress. Its answers are lost."
            : "Starting again will replace the interview in progress."}
        </p>
      ) : null}

      <FormActions
        isPending={isPending}
        error={error}
        submitLabel={replaceArmed ? "Tap again to replace" : hasSession ? "Start a new interview" : "Start interview"}
        submitPendingLabel="Writing your question…"
        note="An AI model receives these details and your answers to write questions and score them."
      />
    </form>
  );
}
