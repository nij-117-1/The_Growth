// src/features/practice/riddle/components/pages/RiddlePage.tsx
/**
 * Riddle Generator page: generate an adaptive riddle, answer it, ask for hints as needed,
 * and get feedback plus a thought-redirection nudge. Past riddles are kept in a local history.
 */
"use client";

import { useEffect, useState } from "react";
import { Brain, Sparkles } from "lucide-react";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { InputField, SelectField } from "@/features/learning/explainer/components/fields";
import { CustomSelectField } from "@/features/practice/components/fields/CustomSelectField";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { generateRiddleAction, evaluateRiddleAction, riddleHintAction } from "../../actions";
import { archiveRound, isRoundSolved } from "../../lib/history";
import {
  RANDOM_CHOICE,
  RiddleFormSchema,
  type RiddleEvaluationRequest,
  type RiddleEvaluationResponse,
  type RiddleFormValues,
  type RiddleHintRequest,
  type RiddleHintResponse,
  type RiddleHistoryEntry,
  type RiddleResponse,
  type RiddleRound,
} from "../../types";
import { cognitiveDomainOptions, difficultyLevelOptions, riddleTypeOptions } from "../../lib/options";
import { RiddleResult } from "../results/RiddleResult";
import { RiddleHistory } from "../results/RiddleHistory";

const STORAGE_KEY = "practice.riddle.form.v1";
const ROUND_KEY = "practice.riddle.round.v2";
const HISTORY_KEY = "practice.riddle.history.v1";
const CONFIRM_WINDOW_MS = 4000;

const DEFAULTS: RiddleFormValues = {
  field_of_interest: "",
  riddle_type: RANDOM_CHOICE,
  target_domain: RANDOM_CHOICE,
  difficulty_level: RANDOM_CHOICE,
};

export function RiddlePage() {
  const persisted = usePersistedForm<RiddleFormValues, RiddleResponse>({
    schema: RiddleFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const round = usePersistedState<RiddleRound | null>({
    key: ROUND_KEY,
    initialValue: null,
  });
  const history = usePersistedState<RiddleHistoryEntry[]>({
    key: HISTORY_KEY,
    initialValue: [],
  });

  // Archives the riddle on screen before it is replaced, so generating or resetting never loses it.
  const archiveCurrent = (current: RiddleRound | null) => {
    if (!current) return;
    history.setValue((previous) =>
      archiveRound(previous, current, new Date().toISOString(), crypto.randomUUID()),
    );
  };

  const generate = useToolRequest<RiddleFormValues, RiddleResponse>({
    run: generateRiddleAction,
    onSuccess: (result) => {
      evaluate.cancel();
      hint.cancel();
      evaluate.reset();
      hint.reset();
      archiveCurrent(round.value);
      round.setValue({ riddle: result, attempts: [], userAnswer: "", hints: [] });
    },
  });
  // Each evaluation carries the riddle text and answer it was made for, so a reply that arrives
  // after a new riddle was generated is dropped instead of scored against the wrong round.
  const evaluate = useToolRequest<
    RiddleEvaluationRequest & { riddleText: string; answer: string },
    { riddleText: string; answer: string; evaluation: RiddleEvaluationResponse }
  >({
    run: async ({ riddleText, answer, ...request }) => ({
      riddleText,
      answer,
      evaluation: await evaluateRiddleAction(request),
    }),
    onSuccess: (result) => {
      round.setValue((current) => {
        if (!current || current.riddle.riddle_text !== result.riddleText) return current;
        return {
          ...current,
          attempts: [...current.attempts, { answer: result.answer, evaluation: result.evaluation }],
          userAnswer: "",
        };
      });
    },
  });
  // Each hint request carries the riddle text it was asked for, so a hint that
  // returns after a new riddle was generated is dropped instead of applied to the wrong round.
  const hint = useToolRequest<RiddleHintRequest & { riddleText: string }, RiddleHintResponse & { riddleText: string }>({
    run: async ({ riddleText, ...request }) => ({ ...(await riddleHintAction(request)), riddleText }),
    onSuccess: (result) => {
      round.setValue((current) => {
        if (!current || current.riddle.riddle_text !== result.riddleText) return current;
        return { ...current, hints: [...(current.hints ?? []), result.hint] };
      });
    },
  });

  const busy = generate.isPending || evaluate.isPending || hint.isPending;
  const busyLabel = generate.isPending
    ? "Crafting the riddle…"
    : evaluate.isPending
      ? "Checking your answer…"
      : "Finding a hint…";

  /** Stops waiting for every request in flight. The server may still finish, but nothing is applied. */
  const stopWaiting = () => {
    generate.cancel();
    evaluate.cancel();
    hint.cancel();
  };

  // A new riddle replaces the open one. Unsolved work is archived to history, but it cannot be
  // reopened, so the first submit asks for a second one.
  const [confirmingReplace, setConfirmingReplace] = useState(false);
  const replacesOpenRiddle =
    round.value !== null &&
    !isRoundSolved(round.value) &&
    (round.value.attempts.length > 0 || (round.value.hints ?? []).length > 0 || round.value.userAnswer.trim() !== "");

  useEffect(() => {
    if (!confirmingReplace) return;
    const timer = setTimeout(() => setConfirmingReplace(false), CONFIRM_WINDOW_MS);
    return () => clearTimeout(timer);
  }, [confirmingReplace]);

  const submitGenerate = persisted.form.handleSubmit((values) => {
    if (replacesOpenRiddle && !confirmingReplace) {
      setConfirmingReplace(true);
      return;
    }
    setConfirmingReplace(false);
    generate.execute(values);
  });
  const errors = persisted.form.formState.errors;

  const handleEvaluate = (answer: string) => {
    const current = round.value;
    if (!current || !answer.trim()) return;
    const { riddle } = current;
    const trimmed = answer.trim();
    round.setValue({ ...current, userAnswer: trimmed });
    evaluate.execute({
      riddleText: riddle.riddle_text,
      answer: trimmed,
      riddle_text: riddle.riddle_text,
      solution: riddle.solution,
      user_answer: trimmed,
    });
  };

  const handleHint = () => {
    const current = round.value;
    if (!current) return;
    const { riddle } = current;
    hint.execute({
      riddleText: riddle.riddle_text,
      riddle_context: riddle.riddle_text,
      riddle_type: riddle.riddle_type ?? "riddle",
      official_solution: riddle.solution,
      previous_hints: current.hints ?? [],
    });
  };

  const handleToggleSolution = () => {
    const current = round.value;
    if (!current) return;
    const opening = !current.solutionVisible;
    round.setValue({
      ...current,
      solutionVisible: opening,
      // Opening the solution before a correct answer counts as giving up.
      gaveUp: current.gaveUp || (opening && !isRoundSolved(current)),
    });
  };

  const handleNewRiddle = () => {
    evaluate.cancel();
    hint.cancel();
    evaluate.reset();
    hint.reset();
    archiveCurrent(round.value);
    round.setValue(null);
    persisted.resetDraft();
  };

  const handleAnswerChange = (answer: string) => {
    const current = round.value;
    if (current) round.setValue({ ...current, userAnswer: answer });
  };

  return (
    <ExplainerPageShell
      title="Riddle Generator"
      description="Generate a riddle — classic, wordplay, logic, lateral, cryptic clue, or your own type — then keep guessing until you crack it, using hints when you need them."
      hasResult={Boolean(round.value)}
      busy={busy}
      busyLabel={busyLabel}
      onStop={stopWaiting}
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={handleNewRiddle}
          onClear={handleNewRiddle}
          confirmReset
          disabled={generate.isPending || evaluate.isPending || hint.isPending}
        />
      }
      form={
        <form onSubmit={submitGenerate} className="space-y-4">
          <InputField
            label="Topic (optional)"
            htmlFor="riddle_topic"
            placeholder="e.g. Space, Ancient Architecture — or leave blank"
            disabled={generate.isPending}
            hint="Leave blank to let the riddle come from any theme."
            {...persisted.form.register("field_of_interest")}
            error={errors.field_of_interest?.message}
          />
          <CustomSelectField
            label="Riddle Type"
            name="riddle_type"
            htmlFor="riddle_type"
            control={persisted.form.control}
            options={riddleTypeOptions}
            disabled={generate.isPending}
            customPlaceholder="e.g. Rebus, Rhyming riddle, Kenning"
            error={errors.riddle_type?.message}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <CustomSelectField
              label="Cognitive Domain"
              name="target_domain"
              htmlFor="riddle_domain"
              control={persisted.form.control}
              options={cognitiveDomainOptions}
              disabled={generate.isPending}
              customPlaceholder="e.g. Memory, Pattern recognition"
              hint="The thinking skill the riddle trains."
              error={errors.target_domain?.message}
            />
            <SelectField
              label="Difficulty"
              name="difficulty_level"
              htmlFor="riddle_difficulty"
              control={persisted.form.control}
              options={difficultyLevelOptions}
              disabled={generate.isPending}
              error={errors.difficulty_level?.message}
            />
          </div>
          <p className="flex items-start gap-2 rounded-md border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
            Riddles and feedback are AI-generated. Your topic, your choices, and your answers are sent to your
            configured AI model.
          </p>
          <FormActions
            isPending={generate.isPending}
            error={generate.error}
            submitLabel={confirmingReplace ? "Tap again to replace this riddle" : "Generate riddle"}
            submitPendingLabel="Crafting the riddle…"
            note={
              confirmingReplace
                ? "This replaces the riddle on screen. It stays in Past riddles."
                : undefined
            }
          />
        </form>
      }
      result={
        <div className="space-y-4">
          {round.value ? (
            <RiddleResult
              key={round.value.riddle.riddle_text}
              riddle={round.value.riddle}
              attempts={round.value.attempts}
              userAnswer={round.value.userAnswer}
              hints={round.value.hints ?? []}
              isPending={evaluate.isPending}
              error={evaluate.error}
              isHintPending={hint.isPending}
              hintError={hint.error}
              isGenerating={generate.isPending}
              solutionVisible={Boolean(round.value.solutionVisible)}
              onAnswerChange={handleAnswerChange}
              onEvaluate={handleEvaluate}
              onRequestHint={handleHint}
              onToggleSolution={handleToggleSolution}
              onNextRiddle={() => submitGenerate()}
            />
          ) : (
            <EmptyResult
              icon={Brain}
              title="No riddle yet"
              description='Try "lighthouses" with a lateral riddle at novice level, "ancient bridges" as a cryptic clue, or leave everything on Random.'
            />
          )}
          {history.value.length > 0 && (
            <RiddleHistory entries={history.value} onClear={history.clear} />
          )}
        </div>
      }
    />
  );
}
