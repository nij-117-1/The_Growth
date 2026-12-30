// Adopted design (design-lab, 2026-12-30). Differs on purpose: the guess is picked on each option's own
// row (one tap, no separate guess section); the example questions sit on the form page, so phones see
// them too; after a solve the rows mark the correct option and the user's wrong pick; a "Next question"
// step clears the form after a result, with a two-tap confirm.
// src/features/practice/testing-portal/components/forms/SolverForm.tsx
/**
 * MCQ solver form. The user can paste a whole question with its options and
 * have it split into fields, or fill the fields directly. Supports 2 to 6
 * options, an optional screenshot, and an optional pick of the user's own
 * answer, so the result can say whether they were right.
 * Data: the question, options and guess are saved in this app's session, per user and per skill. The
 * screenshot is never saved, so it must be attached again after a visit. Nothing is shared with other apps.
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
import { TextareaField, InputField } from "@/features/learning/explainer/components/fields";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { FileUploadField } from "@/features/tools/components/FileUploadField";
import { unwrapAction } from "@/lib/action-result";
import { solveMcqAction } from "../../actions/solveMcq";
import {
  OPTION_LETTERS,
  SolverFormSchema,
  optionLetters,
  type McqSolverResponse,
  type SolverFormValues,
} from "../../types";
import { parseMcqText } from "../../lib/parseMcq";
import { optionMark } from "../../lib/option-marks";
import { SolverResult } from "../results/SolverResult";
import { AiDataNote } from "../AiNotice";
import { MoreOptions } from "./MoreOptions";
import { SolverOptionRow } from "./SolverOptionRow";

const STORAGE_KEY = "practice.testing-portal.solver.v1";
const GUESS_HINT_ID = "solver_guess_hint";

/** One click fills the form with these, ready to solve. */
const SOLVER_EXAMPLES = [
  "What is the primary function of the mitochondria?\nA) Protein synthesis\nB) ATP production\nC) Storage\nD) Waste",
  "Which HTTP method is safe and idempotent for reading data?\nA) POST\nB) GET\nC) PATCH\nD) CONNECT",
  "Which sorting algorithm has an average time of O(n log n)?\nA) Bubble\nB) Insertion\nC) Merge\nD) Selection",
] as const;

const DEFAULTS: SolverFormValues = {
  question: "",
  context: "",
  option_count: 4,
  options: { A: "", B: "", C: "", D: "", E: "", F: "" },
  user_choice: "",
  has_image: false,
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
    run: async ({ values, file }) => unwrapAction(await solveMcqAction(values, file)),
    onSuccess: persisted.setResult,
  });

  const [file, setFile] = useState<File | null>(null);

  const errors = persisted.form.formState.errors;
  // The persisted result holds the latest successful run, so a reset or clear also clears the answer.
  const result = persisted.result;
  // The file is not saved between visits, so only report one that is really attached.
  const submit = (values: SolverFormValues) => tool.execute({ values: { ...values, has_image: Boolean(file) }, file });
  const [question, count, options, context, userChoice] = useWatch({
    control: persisted.form.control,
    name: ["question", "option_count", "options", "context", "user_choice"],
  });
  const letters = optionLetters(count);
  const hasQuestion = Boolean(question?.trim());

  function attach(next: File | null) {
    setFile(next);
    persisted.form.setValue("has_image", Boolean(next));
    if (next) persisted.form.clearErrors(["question", "options"]);
  }

  /** Splits a whole question into the fields. False when the text is not one. */
  function fillFrom(text: string): boolean {
    const parsed = parseMcqText(text);
    if (!parsed?.question) return false;
    persisted.form.setValue("question", parsed.question);
    persisted.form.setValue("option_count", parsed.count);
    for (const letter of OPTION_LETTERS) {
      persisted.form.setValue(`options.${letter}`, parsed.options[letter] ?? "");
    }
    persisted.form.setValue("user_choice", "");
    persisted.form.clearErrors();
    return true;
  }

  function setCount(next: number) {
    persisted.form.setValue("option_count", next);
    if (userChoice && !optionLetters(next).includes(userChoice as (typeof OPTION_LETTERS)[number])) {
      persisted.form.setValue("user_choice", "");
    }
  }

  /** Clears question, options and guess, so the next one starts empty. Asked for by the two-tap in the result. */
  function startNext() {
    persisted.resetDraft();
    setFile(null);
  }

  return (
    <ExplainerPageShell
      title="Solve an MCQ"
      description="Stuck on a question? Paste it, guess if you like, and learn which option is right and why the others are not."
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
          {!hasQuestion && !result && (
            // Shown on phones too: the result page is empty until a question is solved.
            <div className="space-y-2 rounded-lg border border-border/60 bg-card p-4">
              <p className="text-sm font-medium">Start with an example</p>
              <div className="flex flex-col items-start gap-2">
                {SOLVER_EXAMPLES.map((example) => (
                  <Button
                    key={example}
                    type="button"
                    variant="outline"
                    className="h-auto min-h-11 justify-start whitespace-normal py-2 text-left lg:h-auto lg:min-h-8"
                    disabled={tool.isPending}
                    onClick={() => fillFrom(example)}
                  >
                    {example.split("\n")[0]}
                  </Button>
                ))}
              </div>
            </div>
          )}
          <TextareaField
            label="Question"
            htmlFor="solver_question"
            placeholder={"Paste the whole thing here:\nWhich method is safe?\nA) POST\nB) GET"}
            hint="Paste the question with its A) B) C) options and the fields below fill themselves."
            disabled={tool.isPending}
            onPaste={(event) => {
              if (fillFrom(event.clipboardData.getData("text"))) event.preventDefault();
            }}
            {...persisted.form.register("question")}
            error={errors.question?.message}
          />
          <div className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <p className="text-sm font-medium">Options</p>
              <p id={GUESS_HINT_ID} className="text-xs text-muted-foreground">
                Tap a letter to guess first. The answer then shows if you were right.
              </p>
            </div>
            {letters.map((letter) => (
              <SolverOptionRow
                key={letter}
                letter={letter}
                register={persisted.form.register(`options.${letter}`)}
                error={errors.options?.[letter]?.message}
                disabled={tool.isPending}
                picked={userChoice === letter}
                guessHintId={GUESS_HINT_ID}
                mark={optionMark(letter, result)}
                onPick={() => persisted.form.setValue("user_choice", userChoice === letter ? "" : letter)}
              />
            ))}
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-11 lg:h-8"
                disabled={tool.isPending || count >= 6}
                onClick={() => setCount(count + 1)}
              >
                Add option
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-11 lg:h-8"
                disabled={tool.isPending || count <= 2}
                onClick={() => {
                  persisted.form.setValue(`options.${letters[count - 1]}`, "");
                  setCount(count - 1);
                }}
              >
                Remove option {letters[count - 1]}
              </Button>
            </div>
          </div>
          <Disclosure
            title={file ? `Screenshot attached: ${file.name}` : "Or use a screenshot or photo"}
            className="bg-muted/30 max-lg:[&>summary]:min-h-11"
          >
            <FileUploadField
              label="Screenshot (optional)"
              htmlFor="solver_image"
              value={file}
              onChange={attach}
              accept="image/png,image/jpeg,image/webp"
              hint="With an image you can leave the fields empty. Not saved between visits."
              disabled={tool.isPending}
            />
          </Disclosure>
          <MoreOptions summary={[context || "no context"]} hasError={Boolean(errors.context)}>
            <InputField
              label="Context (optional)"
              htmlFor="solver_context"
              placeholder="e.g. High School Biology Quiz"
              disabled={tool.isPending}
              {...persisted.form.register("context")}
              error={errors.context?.message}
            />
          </MoreOptions>
          <AiDataNote>
            The question, the options, the context and any screenshot you attach are sent to an AI model to work out
            the answer. Leave out personal or confidential information.
          </AiDataNote>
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
            onNext={startNext}
            nextDisabled={tool.isPending}
          />
        ) : (
          <EmptyResult
            icon={SearchCheck}
            title="No analysis yet"
            description="Fill in the question and its options, then press Solve. The correct option and the reasoning appear here."
          />
        )
      }
    />
  );
}
