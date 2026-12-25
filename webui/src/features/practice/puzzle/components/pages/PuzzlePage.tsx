// src/features/practice/puzzle/components/pages/PuzzlePage.tsx
/**
 * Puzzle Generator page: generate a personalized cognitive puzzle, answer it,
 * ask for hints as needed, reveal the solution when you choose, and reopen past puzzles.
 */
"use client";

import { useRef } from "react";
import { useWatch } from "react-hook-form";
import { Puzzle } from "lucide-react";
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
import {
  evaluatePuzzleAction,
  generatePuzzleAction,
  puzzleHintAction,
  revealPuzzleSolutionAction,
} from "../../actions";
import {
  PuzzleFormSchema,
  RANDOM_CHOICE,
  type DifficultyLevel,
  type PuzzleEvaluationRequest,
  type PuzzleEvaluationResponse,
  type PuzzleFormValues,
  type PuzzleHintRequest,
  type PuzzleHintResponse,
  type PuzzleResponse,
  type PuzzleRevealRequest,
  type PuzzleRevealResponse,
  type PuzzleRound,
} from "../../types";
import { upsertRound } from "../../lib/history";
import { cognitiveDomainOptions, difficultyLevelOptions, puzzleTypeOptions } from "../../lib/options";
import { PuzzleResult } from "../results/PuzzleResult";
import { PuzzleHistory } from "../results/PuzzleHistory";

const STORAGE_KEY = "practice.puzzle.form.v1";
// v3: the solution is sealed on the server, so older rounds (which held it in plain text) are ignored.
const ROUND_KEY = "practice.puzzle.round.v3";
const HISTORY_KEY = "practice.puzzle.history.v1";

const DEFAULTS: PuzzleFormValues = {
  field_of_interest: "",
  puzzle_type: RANDOM_CHOICE,
  target_domain: RANDOM_CHOICE,
  difficulty_level: "intermediate",
};

/** Result of a hint or reveal request, tagged with the round it belongs to. */
type RoundScoped<T> = T & { roundId: string };

export function PuzzlePage() {
  const persisted = usePersistedForm<PuzzleFormValues, PuzzleResponse>({
    schema: PuzzleFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const round = usePersistedState<PuzzleRound | null>({
    key: ROUND_KEY,
    initialValue: null,
  });
  const history = usePersistedState<PuzzleRound[]>({
    key: HISTORY_KEY,
    initialValue: [],
  });

  /** Keeps a finished or abandoned round in the history, so replacing it never loses it. */
  const archive = (previous: PuzzleRound | null) => {
    if (previous) history.setValue((list) => upsertRound(list, previous));
  };

  const generate = useToolRequest<PuzzleFormValues, PuzzleResponse>({
    run: async (values) => unwrapAction(await generatePuzzleAction(values)),
    onSuccess: (result) => {
      const values = persisted.form.getValues();
      evaluate.reset();
      hint.reset();
      reveal.reset();
      archive(round.value);
      round.setValue({
        id: globalThis.crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        settings: {
          field_of_interest: values.field_of_interest ?? "",
          // Record what was actually used, so "Random" never shows up as a setting in history.
          puzzle_type: result.puzzle_type ?? values.puzzle_type,
          target_domain: result.target_domain ?? values.target_domain,
          difficulty_level: result.difficulty_level ?? "intermediate",
        },
        puzzle: result,
        attempts: [],
        userAnswer: "",
        hints: [],
      });
    },
  });
  // Each request carries the round id and answer it was made for, so a late reply
  // (for an earlier puzzle, or after "Stop waiting") is dropped instead of applied to the current one.
  const evaluate = useToolRequest<
    PuzzleEvaluationRequest & { roundId: string; answer: string },
    RoundScoped<{ answer: string; evaluation: PuzzleEvaluationResponse }>
  >({
    run: async ({ roundId, answer, ...request }) => ({
      roundId,
      answer,
      evaluation: unwrapAction(await evaluatePuzzleAction(request)),
    }),
    onSuccess: (result) => {
      round.setValue((current) => {
        if (!current || current.id !== result.roundId) return current;
        return {
          ...current,
          attempts: [...current.attempts, { answer: result.answer, evaluation: result.evaluation }],
          userAnswer: "",
        };
      });
    },
  });
  // Each request carries the round id it was made for, so a late response
  // from an earlier puzzle is dropped instead of applied to the current one.
  const hint = useToolRequest<PuzzleHintRequest & { roundId: string }, RoundScoped<PuzzleHintResponse>>({
    run: async ({ roundId, ...request }) => ({ ...unwrapAction(await puzzleHintAction(request)), roundId }),
    onSuccess: (result) => {
      round.setValue((current) => {
        if (!current || current.id !== result.roundId) return current;
        return { ...current, hints: [...current.hints, result.hint] };
      });
    },
  });
  const reveal = useToolRequest<PuzzleRevealRequest & { roundId: string }, RoundScoped<PuzzleRevealResponse>>({
    run: async ({ roundId, ...request }) => ({ ...unwrapAction(await revealPuzzleSolutionAction(request)), roundId }),
    onSuccess: (result) => {
      round.setValue((current) => {
        if (!current || current.id !== result.roundId) return current;
        return {
          ...current,
          revealedSolution: result.solution,
          gaveUp: current.gaveUp || !current.attempts.some((attempt) => attempt.evaluation.is_correct),
        };
      });
    },
  });

  const resultTop = useRef<HTMLDivElement>(null);
  const errors = persisted.form.formState.errors;
  const [chosenType, chosenDomain] = useWatch({ control: persisted.form.control, name: ["puzzle_type", "target_domain"] });
  const moreSummary = [chosenType, chosenDomain]
    .map((value, index) => (value === RANDOM_CHOICE ? `Any ${index === 0 ? "type" : "skill"}` : value || "Custom"))
    .join(" · ");
  const current = round.value;

  const busy = generate.isPending || evaluate.isPending || hint.isPending || reveal.isPending;
  const busyLabel = generate.isPending
    ? "Crafting the puzzle…"
    : evaluate.isPending
      ? "Checking your answer…"
      : hint.isPending
        ? "Finding a hint…"
        : "Opening the solution…";

  /** Stops waiting for every request in flight. The server may still finish, but nothing is applied. */
  const stopWaiting = () => {
    generate.cancel();
    evaluate.cancel();
    hint.cancel();
    reveal.cancel();
  };

  const handleEvaluate = (answer: string) => {
    if (!current || !answer.trim()) return;
    const trimmed = answer.trim();
    round.setValue({ ...current, userAnswer: trimmed });
    evaluate.execute({
      roundId: current.id,
      answer: trimmed,
      puzzle_context: current.puzzle.puzzle_text,
      puzzle_type: puzzleTypeOf(current),
      sealed_solution: current.puzzle.sealed_solution,
      user_response: trimmed,
    });
  };

  const handleHint = () => {
    if (!current) return;
    hint.execute({
      roundId: current.id,
      puzzle_context: current.puzzle.puzzle_text,
      puzzle_type: puzzleTypeOf(current),
      sealed_solution: current.puzzle.sealed_solution,
      previous_hints: current.hints,
    });
  };

  const handleReveal = () => {
    if (!current) return;
    reveal.execute({ roundId: current.id, sealed_solution: current.puzzle.sealed_solution });
  };

  const handleNewPuzzle = () => {
    evaluate.reset();
    hint.reset();
    reveal.reset();
    archive(current);
    round.setValue(null);
    persisted.resetDraft();
  };

  /** Generates again with the current form settings, optionally at another level. */
  const handleNextPuzzle = (level?: DifficultyLevel) => {
    if (level) persisted.form.setValue("difficulty_level", level);
    void persisted.form.handleSubmit(generate.execute)();
  };

  /** Brings a past puzzle back. The open one moves to the history, so nothing is lost. */
  const handleResume = (id: string) => {
    const past = history.value.find((item) => item.id === id);
    if (!past || busy) return;
    evaluate.reset();
    hint.reset();
    reveal.reset();
    history.setValue((list) => {
      const rest = list.filter((item) => item.id !== id);
      return current ? upsertRound(rest, current) : rest;
    });
    round.setValue(past);
    resultTop.current?.scrollIntoView({ block: "nearest" });
  };

  const handleAnswerChange = (answer: string) => {
    if (current) round.setValue({ ...current, userAnswer: answer });
  };

  const pastRounds = history.value.filter((item) => item.id !== current?.id);

  return (
    <ExplainerPageShell
      title="Puzzle Generator"
      description="Sharpen your reasoning: solve a fresh puzzle, take a hint only when stuck, and see where your logic slipped."
      hasResult={Boolean(current) || pastRounds.length > 0}
      resultLabel={current ? "Back to your puzzle" : "Past puzzles"}
      backLabel="Change settings"
      busy={busy}
      busyLabel={busyLabel}
      onStop={stopWaiting}
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={handleNewPuzzle}
          onClear={handleNewPuzzle}
          confirmReset
          disabled={busy}
        />
      }
      form={
        <form onSubmit={persisted.form.handleSubmit(generate.execute)} className="space-y-4">
          <InputField
            label="Theme (optional)"
            htmlFor="puzzle_topic"
            className="md:max-lg:h-11 md:max-lg:text-base"
            placeholder="e.g. Ancient Egypt, space travel"
            disabled={generate.isPending}
            hint="Leave blank for a surprise."
            {...persisted.form.register("field_of_interest")}
            error={errors.field_of_interest?.message}
          />
          <SelectField
            label="Difficulty"
            name="difficulty_level"
            htmlFor="puzzle_difficulty"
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
            defaultOpen={Boolean(errors.puzzle_type || errors.target_domain)}
          >
            <CustomSelectField
              label="Puzzle Type"
              name="puzzle_type"
              htmlFor="puzzle_type"
              control={persisted.form.control}
              options={puzzleTypeOptions}
              disabled={generate.isPending}
              customPlaceholder="e.g. Crossword, Nonogram, Riddle in rhyme"
              error={errors.puzzle_type?.message}
            />
            <CustomSelectField
              label="Thinking skill"
              name="target_domain"
              htmlFor="puzzle_domain"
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
            submitLabel="New puzzle"
            submitPendingLabel="Crafting the puzzle…"
            note="AI writes and checks each puzzle. Your theme, choices, and answers are sent to your AI model."
          />
        </form>
      }
      result={
        <div ref={resultTop} className="space-y-4">
          {current ? (
            <PuzzleResult
              key={current.id}
              puzzle={current.puzzle}
              attempts={current.attempts}
              userAnswer={current.userAnswer}
              hints={current.hints}
              revealedSolution={current.revealedSolution}
              gaveUp={Boolean(current.gaveUp)}
              isPending={evaluate.isPending}
              error={evaluate.error}
              isHintPending={hint.isPending}
              hintError={hint.error}
              isRevealPending={reveal.isPending}
              revealError={reveal.error}
              isGenerating={generate.isPending}
              onAnswerChange={handleAnswerChange}
              onEvaluate={handleEvaluate}
              onRequestHint={handleHint}
              onRevealSolution={handleReveal}
              onNextPuzzle={handleNextPuzzle}
            />
          ) : (
            <EmptyResult
              icon={Puzzle}
              title="No puzzle yet"
              description="Press New puzzle to start. Add a theme like “Ancient Egypt” if you want one."
            />
          )}
          <PuzzleHistory
            past={pastRounds}
            current={current}
            disabled={busy}
            onResume={handleResume}
          />
        </div>
      }
    />
  );
}

const PUZZLE_TYPE_GUESSES = ["riddle", "logic grid", "sequence", "wordplay", "cipher"] as const;

/** The puzzle type used to generate the round. Falls back to the form setting, then a text guess. */
function puzzleTypeOf(round: PuzzleRound): string {
  if (round.puzzle.puzzle_type) return round.puzzle.puzzle_type;
  if (round.settings.puzzle_type) return round.settings.puzzle_type;
  const text = round.puzzle.puzzle_text.toLowerCase();
  return PUZZLE_TYPE_GUESSES.find((type) => text.includes(type)) ?? "riddle";
}
