// src/features/learning/explainer/components/pages/SocraticToolPage.tsx
/**
 * Socratic Mentor tool page. Prefilled, localStorage-persisted form wired to
 * the socratic Server Action. The mentor asks guiding questions instead of
 * giving answers; hints are revealed on demand.
 */
"use client";

import type { z } from "zod";
import { SocraticRequestSchema, SocraticResponse } from "../../types";
import { socraticAction } from "../../actions/socratic";
import { usePersistedForm } from "../../hooks/usePersistedForm";
import { useResultHistory } from "../../hooks/useResultHistory";
import { useToolRequest } from "../../hooks/useToolRequest";
import { ExplainerPageShell } from "../ExplainerPageShell";
import { DraftStatus } from "../DraftStatus";
import { FormActions } from "../FormActions";
import { EmptyResult } from "../EmptyResult";
import { ResultHistory } from "../ResultHistory";
import { CustomSelectField, InputField, SliderField, TextareaField } from "../fields";
import { SocraticResult } from "../results/SocraticResult";
import { expertiseLevelOptions, questionCategoryOptions } from "../../lib/options";
import { RANDOM_CHOICE } from "@/lib/random-choice";

type SocraticFormValues = z.infer<typeof SocraticRequestSchema>;

const STORAGE_KEY = "learning.explainer.socratic.v1";
const HISTORY_KEY = "learning.explainer.socratic.history.v1";

const DEFAULTS: SocraticFormValues = {
  topic: "",
  context: "",
  user_instructions: "",
  level: "intermediate",
  question_category: RANDOM_CHOICE,
  num_questions: 3,
};

export function SocraticToolPage() {
  const persisted = usePersistedForm<SocraticFormValues, SocraticResponse>({
    schema: SocraticRequestSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const resultHistory = useResultHistory<SocraticFormValues, SocraticResponse>({
    storageKey: HISTORY_KEY,
    formSchema: SocraticRequestSchema,
  });
  const tool = useToolRequest<SocraticFormValues, SocraticResponse>({
    run: socraticAction,
    onSuccess: (response, input) => {
      persisted.setResult(response);
      resultHistory.add(input.topic, input, response);
    },
  });

  function openFromHistory(id: string) {
    const entry = resultHistory.entries.find((item) => item.id === id);
    if (!entry) return;
    persisted.form.reset(entry.form);
    tool.reset();
    persisted.setResult(entry.result);
  }

  const errors = persisted.form.formState.errors;
  const result = tool.data ?? persisted.result;

  return (
    <ExplainerPageShell
      title="Socratic Mentor"
      description="Guided questions and hints that lead you to the crux of a topic, without giving the answer away."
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
      busyLabel="Asking questions…"
      hasResult={Boolean(result)}
      history={
        <ResultHistory
          entries={resultHistory.entries}
          onOpen={openFromHistory}
          onClear={resultHistory.clear}
          disabled={tool.isPending}
        />
      }
      form={
        <form onSubmit={persisted.form.handleSubmit(tool.execute)} className="space-y-4">
          <InputField
            label="Topic"
            htmlFor="topic"
            placeholder="e.g. Supply and demand equilibrium"
            disabled={tool.isPending}
            {...persisted.form.register("topic")}
            error={errors.topic?.message}
          />
          <TextareaField
            label="Context / Background Material"
            htmlFor="context"
            placeholder="Paste the material you want to be quizzed on"
            disabled={tool.isPending}
            {...persisted.form.register("context")}
            error={errors.context?.message}
          />
          <TextareaField
            label="Special Instructions (optional)"
            htmlFor="user_instructions"
            placeholder="e.g. Focus on real-world pricing examples"
            disabled={tool.isPending}
            {...persisted.form.register("user_instructions")}
            error={errors.user_instructions?.message}
          />
          <CustomSelectField
            label="Level"
            name="level"
            htmlFor="level"
            control={persisted.form.control}
            options={expertiseLevelOptions}
            disabled={tool.isPending}
            error={errors.level?.message}
            customPlaceholder="e.g. graduate"
          />
          <CustomSelectField
            label="Question Category"
            name="question_category"
            htmlFor="question_category"
            control={persisted.form.control}
            options={questionCategoryOptions}
            disabled={tool.isPending}
            error={errors.question_category?.message}
            hint="Random picks a framework for you. Choose Other / Custom to type your own."
            customPlaceholder="e.g. analogy-first"
          />
          <SliderField
            label="Number of Questions"
            name="num_questions"
            htmlFor="num_questions"
            control={persisted.form.control}
            min={1}
            max={10}
            disabled={tool.isPending}
            error={errors.num_questions?.message}
            formatValue={(value) => `${value} ${value === 1 ? "question" : "questions"}`}
          />
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel="Start Session"
            submitPendingLabel="Asking questions…"
            note="AI-generated. Your topic, material and instructions are sent to the AI model."
          />
        </form>
      }
      result={
        result ? (
          <SocraticResult
            result={result}
            busy={tool.isPending}
            onRegenerate={() => void persisted.form.handleSubmit(tool.execute)()}
          />
        ) : (
          <EmptyResult
            title="No session yet"
            description="Add a topic and some material, then start a session to get guiding questions here."
          />
        )
      }
    />
  );
}
