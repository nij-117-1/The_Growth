// src/features/practice/testing-portal/components/forms/AnswerForm.tsx
/**
 * Subject Matter Expert answer form: question, context, difficulty and
 * response format wired to the generateAnswer Server Action.
 * Data: the draft and the last answer are saved in this app's session, per user and per skill.
 * Nothing is shared with other apps. The Server Action only calls the model and stores nothing.
 */
"use client";

import { Sparkles } from "lucide-react";
import { useState } from "react";
import { useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { ResultHistory } from "@/features/learning/explainer/components/ResultHistory";
import { InputField, SelectField, TextareaField } from "@/features/learning/explainer/components/fields";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useResultHistory } from "@/features/learning/explainer/hooks/useResultHistory";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { unwrapAction } from "@/lib/action-result";
import { generateAnswerAction } from "../../actions/generateAnswer";
import {
  AnswerFormSchema,
  type AnswerFormValues,
  type AnswerResponse,
} from "../../types";
import { difficultyOptions, responseFormatOptions } from "../../lib/options";
import { answerLabel } from "../../lib/answer-label";
import { CustomSelectField } from "@/features/practice/components/fields/CustomSelectField";
import { AnswerResult } from "../results/AnswerResult";
import { AiDataNote } from "../AiNotice";
import { MoreOptions } from "./MoreOptions";

const STORAGE_KEY = "practice.testing-portal.answer.v1";
const HISTORY_KEY = "practice.testing-portal.answer.history.v1";

const DEFAULTS: AnswerFormValues = {
  question: "",
  context: "Job Interview for Senior Developer",
  difficulty: "Expert",
  response_format: "bullet_points",
  custom_instructions: "",
};

const EXAMPLE_QUESTIONS = [
  "How would you design a rate limiter?",
  "Explain consensus mechanisms in blockchain.",
  "Why did you choose that database, and what would make you change it?",
] as const;

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the example questions sit in the form
// column while the question is empty (they were only in the result column, which phones show only
// after a first answer); every answer is kept in "Past results", so a follow-up question no longer
// replaces the answer the person was reading; each answer shows the question it responds to.
export function AnswerForm() {
  const persisted = usePersistedForm<AnswerFormValues, AnswerResponse>({
    schema: AnswerFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const history = useResultHistory<AnswerFormValues, AnswerResponse>({
    storageKey: HISTORY_KEY,
    formSchema: AnswerFormSchema,
  });
  // Bumped when a past result is opened, so the phone shows the result page.
  const [openedKey, setOpenedKey] = useState(0);
  const tool = useToolRequest<AnswerFormValues, AnswerResponse>({
    run: async (values) => unwrapAction(await generateAnswerAction(values)),
    onSuccess: (answer, input) => {
      const stamped: AnswerResponse = { ...answer, question: input.question };
      persisted.setResult(stamped);
      history.add(answerLabel(input.question), input, stamped);
    },
  });

  const errors = persisted.form.formState.errors;
  const [question, context, difficulty, format] = useWatch({
    control: persisted.form.control,
    name: ["question", "context", "difficulty", "response_format"],
  });
  const submit = persisted.form.handleSubmit(tool.execute);
  const ask = (next: string) => {
    if (tool.isPending) return;
    persisted.form.setValue("question", next, { shouldDirty: true });
    void submit();
  };
  const openEntry = (id: string) => {
    const entry = history.entries.find((item) => item.id === id);
    if (!entry) return;
    persisted.form.reset(entry.form, { keepDefaultValues: true });
    persisted.setResult(entry.result);
    setOpenedKey((key) => key + 1);
  };
  // The persisted result holds the latest successful run, so a reset or clear also clears the answer.
  const result = persisted.result;
  const showExamples = !(question ?? "").trim();

  return (
    <ExplainerPageShell
      title="Expert Answer"
      description="See what a strong answer sounds like. Ask any hard question, then follow the likely next questions."
      hasResult={Boolean(result)}
      showResultKey={openedKey}
      busy={tool.isPending}
      busyLabel="Thinking as an expert. This can take a few seconds. Your question is kept."
      onStop={tool.cancel}
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={persisted.resetDraft}
          onClear={persisted.clearDraft}
          disabled={tool.isPending}
          confirmReset
        />
      }
      history={
        <ResultHistory
          entries={history.entries}
          onOpen={openEntry}
          onClear={history.clear}
          disabled={tool.isPending}
        />
      }
      form={
        <form onSubmit={persisted.form.handleSubmit(tool.execute)} className="space-y-4">
          <TextareaField
            label="Question"
            htmlFor="answer_question"
            placeholder="e.g. Explain Consensus Mechanisms in Blockchain."
            hint="Up to 2,000 characters."
            disabled={tool.isPending}
            {...persisted.form.register("question")}
            error={errors.question?.message}
          />
          {showExamples && (
            <div className="space-y-2" role="group" aria-labelledby="answer_examples_title">
              <h2 id="answer_examples_title" className="text-sm font-medium text-muted-foreground">
                Or start with an example
              </h2>
              <div className="flex flex-col items-start gap-2">
                {EXAMPLE_QUESTIONS.map((example) => (
                  <Button
                    key={example}
                    type="button"
                    variant="outline"
                    className="h-auto min-h-11 justify-start whitespace-normal py-2 text-left lg:h-auto lg:min-h-8"
                    disabled={tool.isPending}
                    onClick={() => {
                      persisted.form.setValue("question", example, { shouldDirty: true, shouldValidate: true });
                      persisted.form.setFocus("question");
                    }}
                  >
                    {example}
                  </Button>
                ))}
              </div>
            </div>
          )}
          <MoreOptions
            summary={[difficulty, format, context]}
            hasError={Boolean(errors.context || errors.difficulty || errors.response_format || errors.custom_instructions)}
          >
            <InputField
              label="Context"
              htmlFor="answer_context"
              placeholder="e.g. Job Interview for Senior Developer"
              disabled={tool.isPending}
              {...persisted.form.register("context")}
              error={errors.context?.message}
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <CustomSelectField
                label="Difficulty"
                name="difficulty"
                htmlFor="answer_difficulty"
                control={persisted.form.control}
                options={difficultyOptions}
                disabled={tool.isPending}
                error={errors.difficulty?.message}
                customPlaceholder="e.g. Principal Engineer"
              />
              <SelectField
                label="Response Format"
                name="response_format"
                htmlFor="answer_format"
                control={persisted.form.control}
                options={responseFormatOptions}
                disabled={tool.isPending}
                error={errors.response_format?.message}
              />
            </div>
            <TextareaField
              label="Custom Instructions (optional)"
              htmlFor="answer_instructions"
              placeholder="e.g. Compare PoW, PoS, and PBFT."
              hint="Up to 1,000 characters. Words like tone, length or sources work well."
              disabled={tool.isPending}
              {...persisted.form.register("custom_instructions")}
              error={errors.custom_instructions?.message}
            />
          </MoreOptions>
          <AiDataNote />
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel="Generate Answer"
            submitPendingLabel="Thinking as an expert…"
          />
        </form>
      }
      result={
        result ? (
          <AnswerResult
            result={result}
            onRegenerate={() => void submit()}
            regenerating={tool.isPending}
            onAsk={ask}
          />
        ) : (
          <EmptyResult
            icon={Sparkles}
            title="No answer yet"
            description="You get a model answer, the key concepts it covers, and the questions that could come next."
          />
        )
      }
    />
  );
}
