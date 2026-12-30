// src/features/practice/puzzle/components/pages/PuzzlePage.tsx
// Adopted design (design-lab, 2026-12-30). Differs on purpose: no session list landing and no
// form/result split. A "puzzle desk": a staircase of levels starts a puzzle in one tap; the open
// puzzle sits beside its hints and scratchpad; sessions are a switcher in the header.
/**
 * Puzzle Generator page: pick a level, solve the puzzle, take hints as needed,
 * reveal the solution when you choose, and reopen past puzzles.
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SessionBar } from "@/features/sessions/components/session-bar";
import { trackSessionWork } from "@/features/sessions/components/tool-sessions";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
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
import { suggestedLevel } from "../../lib/progress";
import { LevelBoard } from "../board/LevelBoard";
import { WarmUp } from "../board/WarmUp";
import { PuzzleResult } from "../results/PuzzleResult";
import { PuzzleHistory } from "../results/PuzzleHistory";

const STORAGE_KEY = "practice.puzzle.form.v1";
// v3: the solution is sealed on the server, so older rounds (which held it in plain text) are ignored.
const ROUND_KEY = "practice.puzzle.round.v3";
const HISTORY_KEY = "practice.puzzle.history.v1";

const TOOL_ID = "practice.puzzle";

/** Keeps the session from being switched while a reply is on its way to it. */
async function tracked<T>(work: Promise<T>): Promise<T> {
  const done = trackSessionWork(TOOL_ID);
  try {
    return await work;
  } finally {
    done();
  }
}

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

  // The open puzzle stays open while the learner looks at the levels; nothing moves until a new one arrives.
  const [choosing, setChoosing] = useState(false);
  const [stopped, setStopped] = useState(false);

  /** Keeps a finished or abandoned round in the history, so replacing it never loses it. */
  const archive = (previous: PuzzleRound | null) => {
    if (previous) history.setValue((list) => upsertRound(list, previous));
  };

  const generate = useToolRequest<PuzzleFormValues, PuzzleResponse>({
    run: async (values) => unwrapAction(await tracked(generatePuzzleAction(values))),
    onSuccess: (result) => {
      const values = persisted.form.getValues();
      evaluate.reset();
      hint.reset();
      reveal.reset();
      archive(round.value);
      setChoosing(false);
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
      evaluation: unwrapAction(await tracked(evaluatePuzzleAction(request))),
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
    run: async ({ roundId, ...request }) => ({ ...unwrapAction(await tracked(puzzleHintAction(request))), roundId }),
    onSuccess: (result) => {
      round.setValue((current) => {
        if (!current || current.id !== result.roundId) return current;
        return { ...current, hints: [...current.hints, result.hint] };
      });
    },
  });
  const reveal = useToolRequest<PuzzleRevealRequest & { roundId: string }, RoundScoped<PuzzleRevealResponse>>({
    run: async ({ roundId, ...request }) => ({ ...unwrapAction(await tracked(revealPuzzleSolutionAction(request))), roundId }),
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

  const pageTop = useRef<HTMLDivElement>(null);
  const current = round.value;
  const showBoard = !current || choosing;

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
    setStopped(true);
    generate.cancel();
    evaluate.cancel();
    hint.cancel();
    reveal.cancel();
  };

  const handleEvaluate = (answer: string) => {
    if (!current || !answer.trim()) return;
    const trimmed = answer.trim();
    round.setValue({ ...current, userAnswer: trimmed });
    setStopped(false);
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
    setStopped(false);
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
    setChoosing(false);
    persisted.resetDraft();
  };

  /** Writes a puzzle with the current settings, optionally at another level. */
  const startPuzzle = (level?: DifficultyLevel | typeof RANDOM_CHOICE) => {
    if (busy) return;
    if (level) persisted.form.setValue("difficulty_level", level);
    setStopped(false);
    void persisted.form.handleSubmit(generate.execute)();
  };

  /** Brings a past puzzle back. The open one moves to the history, so nothing is lost. */
  const handleResume = (id: string) => {
    if (id === current?.id) return setChoosing(false);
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
    setChoosing(false);
    pageTop.current?.scrollIntoView({ block: "start" });
  };

  const handleAnswerChange = (answer: string) => {
    if (current) round.setValue({ ...current, userAnswer: answer });
  };

  const pastRounds = history.value.filter((item) => item.id !== current?.id);

  const rounds = current ? [current, ...pastRounds] : pastRounds;

  // A different puzzle or view starts at the top of the page.
  useEffect(() => {
    pageTop.current?.scrollIntoView({ block: "nearest" });
  }, [current?.id, showBoard]);

  return (
    <div ref={pageTop} className="mx-auto w-full max-w-5xl scroll-mt-24 space-y-5">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className={showBoard ? "min-w-0 flex-1 basis-40" : "min-w-0 flex-1 max-sm:flex-none"}>
          <h1 className={showBoard ? "text-xl font-bold tracking-tight sm:text-2xl" : "text-2xl font-bold tracking-tight max-sm:sr-only"}>Puzzle Generator</h1>
          {showBoard && <p className="text-sm text-muted-foreground">One puzzle, your own logic, hints only if you want them.</p>}
        </div>
        <SessionBar inline />
        {!showBoard && (
          <Button type="button" variant="outline" className="h-11 gap-2 max-sm:w-11 max-sm:px-0 sm:h-11 lg:h-9" disabled={busy} onClick={() => setChoosing(true)}>
            <Plus className="h-4 w-4" aria-hidden />
            <span className="max-sm:sr-only">New puzzle</span>
          </Button>
        )}
        <DraftStatus status={persisted.status} onReset={handleNewPuzzle} onClear={handleNewPuzzle} confirmReset disabled={busy} />
      </header>

      {showBoard ? (
        <>
          {current && (
            <Button type="button" variant="ghost" className="h-11 gap-2 sm:h-11 lg:h-9" onClick={() => setChoosing(false)}>
              <ArrowLeft className="h-4 w-4" aria-hidden />
              Back to your open puzzle
            </Button>
          )}
          <LevelBoard
            form={persisted.form}
            rounds={rounds}
            suggested={suggestedLevel(rounds)}
            isPending={generate.isPending}
            disabled={busy}
            error={generate.error}
            onStart={startPuzzle}
          />
          {rounds.length === 0 && <WarmUp />}
        </>
      ) : (
        <>
          {generate.error && (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
              {generate.error}
            </p>
          )}
          <PuzzleResult
            key={current.id}
            puzzle={current.puzzle}
            attempts={current.attempts}
            userAnswer={current.userAnswer}
            hints={current.hints}
            notes={current.notes ?? ""}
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
            onNotesChange={(notes) => round.setValue({ ...current, notes })}
            onEvaluate={handleEvaluate}
            onRequestHint={handleHint}
            onRevealSolution={handleReveal}
            onNextPuzzle={startPuzzle}
          />
        </>
      )}

      <PuzzleHistory
        past={showBoard ? rounds : pastRounds}
        current={showBoard ? null : current}
        disabled={busy}
        onResume={handleResume}
      />

      {(busy || stopped) && (
        <div className="sticky bottom-3 z-10 flex flex-wrap items-center gap-2 rounded-lg border border-primary/40 bg-card p-3 text-sm font-medium shadow-lg">
          {busy && <Loader2 className="h-4 w-4 shrink-0 text-primary motion-safe:animate-spin" aria-hidden />}
          <p role="status" className="min-w-0 flex-1">
            {busy ? busyLabel : "Stopped waiting. The server may still finish, and nothing new is shown."}
          </p>
          <Button type="button" variant="outline" className="h-11 sm:h-11 lg:h-9" onClick={busy ? stopWaiting : () => setStopped(false)}>
            {busy ? "Stop waiting" : "Dismiss"}
          </Button>
        </div>
      )}
    </div>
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
