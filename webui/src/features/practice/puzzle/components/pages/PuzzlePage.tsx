// src/features/practice/puzzle/components/pages/PuzzlePage.tsx
/**
 * Puzzle Generator page: generate a personalized cognitive puzzle, answer it,
 * ask for hints as needed, reveal the solution when you choose, and track past puzzles.
 */
"use client";

import { useEffect, useState } from "react";
import { Puzzle } from "lucide-react";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { InputField, SelectField } from "@/features/learning/explainer/components/fields";
import { CustomSelectField } from "@/features/practice/components/fields/CustomSelectField";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import {
  evaluatePuzzleAction,
  generatePuzzleAction,
  puzzleHintAction,
  revealPuzzleSolutionAction,
} from "../../actions";
import {
  PuzzleFormSchema,
  RANDOM_CHOICE,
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
import { isSolved, upsertRound } from "../../lib/history";
import { cognitiveDomainOptions, difficultyLevelOptions, puzzleTypeOptions } from "../../lib/options";
import { PuzzleResult } from "../results/PuzzleResult";
import { PuzzleHistory } from "../results/PuzzleHistory";

const STORAGE_KEY = "practice.puzzle.form.v1";
// v3: the solution is sealed on the server, so older rounds (which held it in plain text) are ignored.
const ROUND_KEY = "practice.puzzle.round.v3";
const HISTORY_KEY = "practice.puzzle.history.v1";
/** How long the "tap again to replace" prompt waits for the second tap. */
const CONFIRM_WINDOW_MS = 4000;

const DEFAULTS: PuzzleFormValues = {
  field_of_interest: "",
  puzzle_type: RANDOM_CHOICE,
  target_domain: RANDOM_CHOICE,
  difficulty_level: RANDOM_CHOICE,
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
    run: generatePuzzleAction,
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
      evaluation: await evaluatePuzzleAction(request),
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
    run: async ({ roundId, ...request }) => ({ ...(await puzzleHintAction(request)), roundId }),
    onSuccess: (result) => {
      round.setValue((current) => {
        if (!current || current.id !== result.roundId) return current;
        return { ...current, hints: [...current.hints, result.hint] };
      });
    },
  });
  const reveal = useToolRequest<PuzzleRevealRequest & { roundId: string }, RoundScoped<PuzzleRevealResponse>>({
    run: async ({ roundId, ...request }) => ({ ...(await revealPuzzleSolutionAction(request)), roundId }),
    onSuccess: (result) => {
      round.setValue((current) => {
        if (!current || current.id !== result.roundId) return current;
        return { ...current, revealedSolution: result.solution };
      });
    },
  });

  const errors = persisted.form.formState.errors;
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

  // A new puzzle replaces the open one. Unsolved work is archived to history, but it cannot be reopened,
  // so the first tap asks for a second one.
  const [confirmingReplace, setConfirmingReplace] = useState(false);
  const replacesOpenPuzzle =
    current !== null &&
    !isSolved(current) &&
    (current.attempts.length > 0 || current.hints.length > 0 || current.userAnswer.trim() !== "");

  useEffect(() => {
    if (!confirmingReplace) return;
    const timer = setTimeout(() => setConfirmingReplace(false), CONFIRM_WINDOW_MS);
    return () => clearTimeout(timer);
  }, [confirmingReplace]);

  const submitGenerate = (values: PuzzleFormValues) => {
    if (replacesOpenPuzzle && !confirmingReplace) {
      setConfirmingReplace(true);
      return;
    }
    setConfirmingReplace(false);
    generate.execute(values);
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

  /** Generates again with the current form settings. The finished round goes to history. */
  const handleNextPuzzle = () => {
    void persisted.form.handleSubmit(generate.execute)();
  };

  const handleAnswerChange = (answer: string) => {
    if (current) round.setValue({ ...current, userAnswer: answer });
  };

  // Show the current round first, then past rounds without a duplicate of the current one.
  const historyRounds = current
    ? [current, ...history.value.filter((item) => item.id !== current.id)]
    : history.value;

  return (
    <ExplainerPageShell
      title="Puzzle Generator"
      description="Generate a personalized cognitive puzzle — riddle, logic grid, sequence, wordplay, cipher, or your own type — then keep guessing until you crack it, using hints when you need them."
      hasResult={Boolean(current)}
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
        <form onSubmit={persisted.form.handleSubmit(submitGenerate)} className="space-y-4">
          <InputField
            label="Field of Interest (optional)"
            htmlFor="puzzle_topic"
            placeholder="e.g. Cyberpunk, Ancient Egypt, Quantum Physics — or leave blank"
            disabled={generate.isPending}
            hint="Leave blank to let the puzzle come from any theme."
            {...persisted.form.register("field_of_interest")}
            error={errors.field_of_interest?.message}
          />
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <CustomSelectField
              label="Cognitive Domain"
              name="target_domain"
              htmlFor="puzzle_domain"
              control={persisted.form.control}
              options={cognitiveDomainOptions}
              disabled={generate.isPending}
              customPlaceholder="e.g. Memory, Pattern recognition"
              error={errors.target_domain?.message}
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
          </div>
          <FormActions
            isPending={generate.isPending}
            error={generate.error}
            submitLabel={confirmingReplace ? "Tap again to replace this puzzle" : "Generate puzzle"}
            submitPendingLabel="Crafting the puzzle…"
            note={
              confirmingReplace
                ? "Your open puzzle moves to Your puzzles, but you cannot continue it from there."
                : "Your topic and settings are sent to your AI model to write the puzzle."
            }
          />
        </form>
      }
      result={
        <div className="space-y-4">
          {current ? (
            <PuzzleResult
              key={current.id}
              puzzle={current.puzzle}
              attempts={current.attempts}
              userAnswer={current.userAnswer}
              hints={current.hints}
              revealedSolution={current.revealedSolution}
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
              description="Try “Ancient Egypt” as a logic grid, “Quantum Physics” as a cipher at expert level, or leave everything on Random. Then generate your first puzzle."
            />
          )}
          <PuzzleHistory rounds={historyRounds} currentId={current?.id ?? null} />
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
