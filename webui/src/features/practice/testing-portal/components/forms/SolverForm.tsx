// src/features/practice/testing-portal/components/forms/SolverForm.tsx
/**
 * MCQ solver form. The user can paste a whole question with its options and
 * have it split into fields, or fill the fields directly. Supports 2 to 6
 * options, an optional screenshot, and an optional pick of the user's own
 * answer, so the result can say whether they were right.
 */
"use client";

import { useState } from "react";
import { useWatch } from "react-hook-form";
import { SearchCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { InputField, SelectField, SliderField, TextareaField } from "@/features/learning/explainer/components/fields";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { FileUploadField } from "@/features/tools/components/FileUploadField";
import { solveMcqAction } from "../../actions/solveMcq";
import {
  OPTION_LETTERS,
  SolverFormSchema,
  optionLetters,
  type McqSolverResponse,
  type SolverFormValues,
} from "../../types";
import { parseMcqText } from "../../lib/parseMcq";
import { SolverResult } from "../results/SolverResult";
import { AiDataNote } from "../AiNotice";

const STORAGE_KEY = "practice.testing-portal.solver.v1";

/** Shown as text only. They are not filled in, so the form and saved draft stay as the user left them. */
const SOLVER_EXAMPLES = [
  "What is the primary function of the mitochondria? A) Protein synthesis B) ATP production C) Storage D) Waste",
  "Which HTTP method is safe and idempotent for reading data? A) POST B) GET C) PATCH D) CONNECT",
  "Which sorting algorithm has an average time of O(n log n)? A) Bubble B) Insertion C) Merge D) Selection",
] as const;

const DEFAULTS: SolverFormValues = {
  question: "",
  context: "",
  option_count: 4,
  options: { A: "", B: "", C: "", D: "", E: "", F: "" },
  user_choice: "",
};

interface SolveRequest {
  values: SolverFormValues;
  file: File | null;
}

export function SolverForm() {
  const persisted = usePersistedForm<SolverFormValues, McqSolverResponse>({
    schema: SolverFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const tool = useToolRequest<SolveRequest, McqSolverResponse>({
    run: ({ values, file }) => solveMcqAction(values, file),
    onSuccess: persisted.setResult,
  });

  const [file, setFile] = useState<File | null>(null);
  const [pasteText, setPasteText] = useState("");
  const [pasteError, setPasteError] = useState<string | null>(null);

  const errors = persisted.form.formState.errors;
  // The persisted result holds the latest successful run, so a reset or clear also clears the answer.
  const result = persisted.result;
  const submit = (values: SolverFormValues) => tool.execute({ values, file });
  const count = useWatch({ control: persisted.form.control, name: "option_count" }) ?? 4;
  const options = useWatch({ control: persisted.form.control, name: "options" });
  const letters = optionLetters(count);
  const letterOptions = letters.map((letter) => ({ value: letter, label: `Option ${letter}` }));

  function fillFromPaste() {
    const parsed = parseMcqText(pasteText);
    if (!parsed) {
      setPasteError("Could not find at least two options labelled A, B, C and so on. Check the labels, or fill the fields below.");
      return;
    }
    if (!parsed.question) {
      setPasteError("No question text found above the options. Add the question, then try again.");
      return;
    }
    setPasteError(null);
    persisted.form.setValue("question", parsed.question);
    persisted.form.setValue("option_count", parsed.count);
    for (const letter of OPTION_LETTERS) {
      persisted.form.setValue(`options.${letter}`, parsed.options[letter] ?? "");
    }
    persisted.form.setValue("user_choice", "");
  }

  return (
    <ExplainerPageShell
      title="Solve an MCQ"
      description="Paste an existing multiple-choice question and get the correct option with the reasoning. You can also check your own pick."
      hasResult={Boolean(result)}
      busy={tool.isPending}
      busyLabel="Analyzing the options. This can take a few seconds. Your question is kept."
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
      form={
        <form onSubmit={persisted.form.handleSubmit(submit)} className="space-y-4">
          <Disclosure title="Paste a whole question" defaultOpen={Boolean(pasteError)} className="bg-muted/30">
            <TextareaField
              label="Paste the whole question (optional)"
              htmlFor="solver_paste"
              placeholder={"What is the primary function of the mitochondria?\nA) Protein synthesis\nB) ATP production\nC) Storage\nD) Waste"}
              disabled={tool.isPending}
              value={pasteText}
              onChange={(event) => setPasteText(event.target.value)}
              onKeyDown={(event) => {
                // Ctrl/Cmd+Enter fills the fields from this text. It never submits the form,
                // so the question fields are not solved before the user has checked them.
                if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
                  event.preventDefault();
                  if (!tool.isPending && pasteText.trim()) fillFromPaste();
                }
              }}
              error={pasteError ?? undefined}
              hint="Put the question first, then one option per line starting with its letter. Press Ctrl+Enter, or the button, to fill the fields."
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-11 sm:h-8"
              disabled={tool.isPending || !pasteText.trim()}
              onClick={fillFromPaste}
            >
              Fill the fields from this text
            </Button>
          </Disclosure>

          <TextareaField
            label="Question"
            htmlFor="solver_question"
            placeholder="Paste the question text."
            disabled={tool.isPending}
            {...persisted.form.register("question")}
            error={errors.question?.message}
          />
          <InputField
            label="Context (optional)"
            htmlFor="solver_context"
            placeholder="e.g. High School Biology Quiz"
            disabled={tool.isPending}
            {...persisted.form.register("context")}
            error={errors.context?.message}
          />
          <SliderField
            label="Number of options"
            name="option_count"
            htmlFor="solver_option_count"
            control={persisted.form.control}
            min={2}
            max={6}
            formatValue={(value) => `${value} options`}
            disabled={tool.isPending}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {letters.map((letter) => (
              <TextareaField
                key={letter}
                label={`Option ${letter}`}
                htmlFor={`solver_option_${letter.toLowerCase()}`}
                placeholder={`Text for option ${letter}`}
                disabled={tool.isPending}
                {...persisted.form.register(`options.${letter}`)}
                error={errors.options?.[letter]?.message}
              />
            ))}
          </div>
          <SelectField
            label="Your answer (optional)"
            name="user_choice"
            htmlFor="solver_user_choice"
            control={persisted.form.control}
            options={letterOptions}
            disabled={tool.isPending}
            placeholder="Pick the option you would choose"
            hint="Choose one to find out whether you were right."
            error={errors.user_choice?.message}
          />
          <FileUploadField
            label="Screenshot (optional)"
            htmlFor="solver_image"
            value={file}
            onChange={setFile}
            accept="image/png,image/jpeg,image/webp"
            hint="Add it if the question has a diagram, table or image. Not saved between visits."
            disabled={tool.isPending}
          />
          <AiDataNote />
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel="Solve the Question"
            submitPendingLabel="Analyzing options…"
          />
        </form>
      }
      result={
        result ? (
          <SolverResult
            result={result}
            options={options}
            onRegenerate={() => persisted.form.handleSubmit(submit)()}
            regenerating={tool.isPending}
          />
        ) : (
          <div className="space-y-3">
            <EmptyResult
              icon={SearchCheck}
              title="No analysis yet"
              description="Paste a question with its options to see the correct answer and reasoning."
            />
            <div className="space-y-2 rounded-lg border border-border/60 bg-card p-4">
              <p className="text-sm font-medium">Examples of questions to paste</p>
              <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                {SOLVER_EXAMPLES.map((example) => (
                  <li key={example}>{example}</li>
                ))}
              </ul>
            </div>
          </div>
        )
      }
    />
  );
}
