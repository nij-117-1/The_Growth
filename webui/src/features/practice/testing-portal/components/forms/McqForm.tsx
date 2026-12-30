// src/features/practice/testing-portal/components/forms/McqForm.tsx
/**
 * MCQ generation form: topic, question style, count, difficulty and scenario
 * wired to the generateMcq Server Action with persisted draft + result.
 * Data: the draft, the set and the answers are saved in this app's session, per user and per skill.
 * Nothing is shared with other apps. The Server Action only calls the model and stores nothing.
 */
"use client";

import { useRef } from "react";
import { useWatch } from "react-hook-form";
import { ListChecks } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { InputField, SliderField, TextareaField } from "@/features/learning/explainer/components/fields";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { unwrapAction } from "@/lib/action-result";
import { generateMcqAction } from "../../actions/generateMcq";
import { McqFormSchema, type McqFormValues, type McqItem, type McqResponse } from "../../types";
import { mcqDifficultyLevelOptions, mcqQuestionTypeOptions } from "../../lib/options";
import { splitPastQuestions } from "../../lib/pastQuestions";
import { CustomSelectField } from "@/features/practice/components/fields/CustomSelectField";
import { McqResult } from "../results/McqResult";
import { PastQuestionsField } from "./PastQuestionsField";
import { AiDataNote } from "../AiNotice";
import { MoreOptions } from "./MoreOptions";

const STORAGE_KEY = "practice.testing-portal.mcq.v1";

const EXAMPLE_TOPICS = ["Python Concurrency", "Database Indexing", "HTTP Caching"] as const;

const DEFAULTS: McqFormValues = {
  topic: "",
  question_type: "practical",
  num_questions: 3,
  difficulty_level: "advanced",
  context_setting: "Senior Backend Engineer Interview",
  custom_instructions: "",
  past_questions: "",
};

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the result opens one question at a time, A to D and the arrow keys answer and move, and after each answer the reader can say how sure they were, so wrong answers given with "Sure" are called out at the end.
export function McqForm() {
  const persisted = usePersistedForm<McqFormValues, McqResponse>({
    schema: McqFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const tool = useToolRequest<McqFormValues, McqResponse>({
    run: async (values) => unwrapAction(await generateMcqAction(values)),
    onSuccess: persisted.setResult,
  });

  const pendingAppend = useRef<McqItem[] | null>(null);
  const appendTool = useToolRequest<McqFormValues, McqResponse>({
    run: async (values) => {
      const previous = pendingAppend.current;
      pendingAppend.current = null;
      const next = unwrapAction(await generateMcqAction(values));
      return previous && previous.length > 0
        ? { ...next, questions: [...previous, ...next.questions] }
        : next;
    },
    onSuccess: persisted.setResult,
  });

  const [questionType, difficulty, contextSetting] = useWatch({
    control: persisted.form.control,
    name: ["question_type", "difficulty_level", "context_setting"],
  });

  const busy = tool.isPending || appendTool.isPending;
  const errors = persisted.form.formState.errors;
  // The persisted result holds the latest successful run (both tools save through setResult), so a
  // new run or a reset replaces the old set. Reading tool.data here kept showing the previous set.
  const result = persisted.result;

  const handleGenerateMore = () => {
    const current = persisted.result;
    if (!current || current.questions.length === 0) return;
    const existing = splitPastQuestions(persisted.form.getValues("past_questions"));
    const questions = current.questions.map((item) => item.question_text);
    pendingAppend.current = current.questions;
    persisted.form.setValue("past_questions", Array.from(new Set([...existing, ...questions])).join("\n"));
    appendTool.execute(persisted.form.getValues());
  };

  return (
    <ExplainerPageShell
      title="MCQ Generator"
      description="Test what you really know before an interview or exam. Name a topic, answer the quiz, and see why each answer is right."
      hasResult={Boolean(result)}
      busy={busy}
      busyLabel={
        appendTool.isPending
          ? "Adding more questions. This can take a few seconds. Your current set is kept."
          : "Generating questions. This can take a few seconds. Your settings are kept."
      }
      onStop={() => {
        tool.cancel();
        appendTool.cancel();
      }}
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={persisted.resetDraft}
          onClear={persisted.clearDraft}
          disabled={busy}
          confirmReset
        />
      }
      form={
        <form onSubmit={persisted.form.handleSubmit(tool.execute)} className="space-y-4">
          <InputField
            label="Topic"
            htmlFor="mcq_topic"
            placeholder="e.g. Python Concurrency"
            disabled={busy}
            {...persisted.form.register("topic")}
            error={errors.topic?.message}
          />
          <SliderField
            label="Number of Questions"
            name="num_questions"
            htmlFor="mcq_num"
            control={persisted.form.control}
            min={1}
            max={10}
            formatValue={(value) => `${value} question${value === 1 ? "" : "s"}`}
            disabled={busy}
          />
          <MoreOptions
            summary={[questionType, difficulty, contextSetting]}
            hasError={Boolean(
              errors.question_type ||
                errors.difficulty_level ||
                errors.context_setting ||
                errors.custom_instructions ||
                errors.past_questions
            )}
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <CustomSelectField
                label="Question Type"
                name="question_type"
                htmlFor="mcq_question_type"
                control={persisted.form.control}
                options={mcqQuestionTypeOptions}
                disabled={busy}
                error={errors.question_type?.message}
                customPlaceholder="e.g. interactive coding"
              />
              <CustomSelectField
                label="Difficulty"
                name="difficulty_level"
                htmlFor="mcq_difficulty"
                control={persisted.form.control}
                options={mcqDifficultyLevelOptions}
                disabled={busy}
                error={errors.difficulty_level?.message}
                customPlaceholder="e.g. graduate-level"
              />
            </div>
            <InputField
              label="Preparing for"
              htmlFor="mcq_context"
              placeholder="e.g. Senior Backend Engineer Interview"
              disabled={busy}
              {...persisted.form.register("context_setting")}
              error={errors.context_setting?.message}
            />
            <TextareaField
              label="Custom Instructions (optional)"
              htmlFor="mcq_instructions"
              placeholder="e.g. Focus on GIL trade-offs."
              disabled={busy}
              {...persisted.form.register("custom_instructions")}
              error={errors.custom_instructions?.message}
            />
            <PastQuestionsField
              name="past_questions"
              control={persisted.form.control}
              registration={persisted.form.register("past_questions")}
              htmlFor="mcq_past"
              disabled={busy}
              error={errors.past_questions?.message}
            />
          </MoreOptions>
          <AiDataNote />
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel="Generate MCQs"
            submitPendingLabel="Generating questions…"
            disabled={appendTool.isPending}
            note={result ? "A new set replaces this one and your answers to it." : undefined}
          />
        </form>
      }
      result={
        result ? (
          <McqResult
            result={result}
            contextSetting={persisted.form.getValues("context_setting")}
            storageKey={STORAGE_KEY}
            onGenerateMore={handleGenerateMore}
            isGeneratingMore={appendTool.isPending}
            generateMoreError={appendTool.error}
            onNewSet={() => persisted.setResult(null)}
          />
        ) : (
          <div className="space-y-3">
            <EmptyResult
              icon={ListChecks}
              title="No questions yet"
              description="Fill in the form and generate to get a fresh set of multiple choice questions."
            />
            <div className="space-y-2 rounded-lg border border-border/60 bg-card p-4">
              <p className="text-sm font-medium">Try a topic</p>
              <div className="flex flex-wrap gap-2">
                {EXAMPLE_TOPICS.map((topic) => (
                  <Button
                    key={topic}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-11 lg:h-8"
                    disabled={busy}
                    onClick={() => {
                      // Fills the Topic field only; the user still presses Generate.
                      persisted.form.setValue("topic", topic, { shouldDirty: true, shouldValidate: true });
                      persisted.form.setFocus("topic");
                    }}
                  >
                    {topic}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        )
      }
    />
  );
}
