// src/features/practice/riddle/components/pages/RiddlePage.tsx
/**
 * Riddle Generator page: generate an adaptive riddle, answer it, ask for hints as needed,
 * and get feedback plus a thought-redirection nudge. Past riddles are kept in a local history.
 */
"use client";

import { useRef } from "react";
import { useWatch } from "react-hook-form";
import { Brain } from "lucide-react";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { InputField, SelectField } from "@/features/learning/explainer/components/fields";
import { CustomSelectField } from "@/features/practice/components/fields/CustomSelectField";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { unwrapAction } from "@/lib/action-result";
import { generateRiddleAction, evaluateRiddleAction, riddleHintAction } from "../../actions";
import { archiveRound, isRoundSolved } from "../../lib/history";
import {
  RANDOM_CHOICE,
  RiddleFormSchema,
  type DifficultyLevel,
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

const DEFAULTS: RiddleFormValues = {
  field_of_interest: "",
  riddle_type: RANDOM_CHOICE,
  target_domain: RANDOM_CHOICE,
  difficulty_level: "intermediate",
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
    run: async (values) => unwrapAction(await generateRiddleAction(values)),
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
      evaluation: unwrapAction(await evaluateRiddleAction(request)),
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
    run: async ({ riddleText, ...request }) => ({ ...unwrapAction(await riddleHintAction(request)), riddleText }),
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

  const submitGenerate = persisted.form.handleSubmit(generate.execute);

  /** Generates the next riddle, optionally at another level. */
  const handleNextRiddle = (level?: DifficultyLevel) => {
    if (level) persisted.form.setValue("difficulty_level", level);
    void submitGenerate();
  };

  /** Brings a past riddle back. The open one moves to the history, so nothing is lost. */
  const handleResume = (id: string) => {
    const past = history.value.find((entry) => entry.id === id);
    if (!past || busy) return;
    evaluate.reset();
    hint.reset();
    history.setValue((list) =>
      archiveRound(
        list.filter((entry) => entry.id !== id),
        round.value,
        new Date().toISOString(),
        crypto.randomUUID(),
      ),
    );
    round.setValue(past.round);
    resultTop.current?.scrollIntoView({ block: "nearest" });
  };

  const resultTop = useRef<HTMLDivElement>(null);
  const errors = persisted.form.formState.errors;
  const [chosenType, chosenDomain] = useWatch({ control: persisted.form.control, name: ["riddle_type", "target_domain"] });
  const moreSummary = [chosenType, chosenDomain]
    .map((value, index) => (value === RANDOM_CHOICE ? `Any ${index === 0 ? "type" : "skill"}` : value || "Custom"))
    .join(" · ");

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
      description="Practise thinking sideways: crack a fresh riddle, take a hint only when stuck, and learn the twist you missed."
      hasResult={Boolean(round.value) || history.value.length > 0}
      resultLabel={round.value ? "Back to your riddle" : "Past riddles"}
      backLabel="Change settings"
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
            label="Theme (optional)"
            htmlFor="riddle_topic"
            className="md:max-lg:h-11 md:max-lg:text-base"
            placeholder="e.g. lighthouses, space"
            disabled={generate.isPending}
            hint="Leave blank for a surprise."
            {...persisted.form.register("field_of_interest")}
            error={errors.field_of_interest?.message}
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
          <Disclosure
            title={
              <span>
                More options
                <span className="ml-2 text-xs font-normal capitalize text-muted-foreground">
                  {moreSummary}
                </span>
              </span>
            }
            defaultOpen={Boolean(errors.riddle_type || errors.target_domain)}
          >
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
            <CustomSelectField
              label="Thinking skill"
              name="target_domain"
              htmlFor="riddle_domain"
              control={persisted.form.control}
              options={cognitiveDomainOptions}
              disabled={generate.isPending}
              customPlaceholder="e.g. Memory, Pattern recognition"
              error={errors.target_domain?.message}
            />
          </Disclosure>
          <FormActions
            isPending={generate.isPending}
            error={generate.error}
            submitLabel="New riddle"
            submitPendingLabel="Crafting the riddle…"
            note="AI writes and checks each riddle. Your theme, choices, and answers are sent to your AI model."
          />
        </form>
      }
      result={
        <div ref={resultTop} className="space-y-4">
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
              gaveUp={Boolean(round.value.gaveUp)}
              onAnswerChange={handleAnswerChange}
              onEvaluate={handleEvaluate}
              onRequestHint={handleHint}
              onToggleSolution={handleToggleSolution}
              onNextRiddle={handleNextRiddle}
            />
          ) : (
            <EmptyResult
              icon={Brain}
              title="No riddle yet"
              description="Press New riddle to start. Add a theme like “lighthouses” if you want one."
            />
          )}
          {history.value.length > 0 && (
            <RiddleHistory
              entries={history.value}
              disabled={busy}
              onResume={handleResume}
              onClear={history.clear}
            />
          )}
        </div>
      }
    />
  );
}
