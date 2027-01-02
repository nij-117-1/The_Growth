// src/features/practice/puzzle/components/pages/PuzzlePage.tsx
// Adopted design (design-lab, 2026-12-30), kept as the working area: a staircase of levels starts a puzzle
// in one tap, and the open puzzle sits beside its hints. Changed for docs/v3.2 (design_standard.md, section 5
// "Stage"): the frame gives the title, mode switch and sessions; the page has one scrolling work panel, the
// setup form and record on the left, the puzzle on the right, and a footer. Each finished puzzle is written to the activity log.
/**
 * Puzzle Generator page: pick a level, solve the puzzle, take hints as needed,
 * reveal the solution when you choose, and reopen past puzzles.
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Difficulty } from "@/features/activity-log/types";
import { trackSessionWork, useSessions } from "@/features/sessions/components/tool-sessions";
import { difficultyFor, logicWhere, THINK_DIFFICULTY_FOR_LEVEL, type LogicWhere } from "@/features/practice/logic-games/lib/place";
import { difficultyPoint } from "@/features/practice/logic-games/lib/record";
import { recordLogicRoundAction } from "@/features/practice/logic-games/actions/round";
import { LogicStage } from "@/features/practice/logic-games/components/LogicStage";
import { LogicTopicNote } from "@/features/practice/logic-games/components/LogicTopicNote";
import { DraftPlacement, DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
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

/** What the page knows about a round, sent with a request so a finished round can be logged. */
interface RoundContext {
  roundId: string;
  hints: number;
  difficulty: Difficulty;
  where: LogicWhere | null;
}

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
  const [stopped, setStopped] = useState(false);

  /** Keeps a finished or abandoned round in the history, so replacing it never loses it. */
  const archive = (previous: PuzzleRound | null) => {
    if (previous) history.setValue((list) => upsertRound(list, previous));
  };

  // The session's skill and subskill. The server takes the topic from a subskill itself; the level sets difficulty.
  const session = useSessions();
  const places = session?.places ?? [];
  const place = session?.active.place ?? null;
  const where = logicWhere(place);
  const stageDifficulty = difficultyFor(place, places, THINK_DIFFICULTY_FOR_LEVEL);
  const withPlace = (values: PuzzleFormValues): PuzzleFormValues =>
    stageDifficulty ? { ...values, difficulty_level: stageDifficulty } : values;

  // The last round the log took, shown in the footer. Failures are said out loud, not hidden.
  const [saved, setSaved] = useState<{ roundId: string; xp: number } | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);

  /** Writes a finished round to the activity log. The server writes it once per round. */
  const recordRound = (context: RoundContext, solved: boolean) => {
    void recordLogicRoundAction({
      game: "puzzle",
      roundId: context.roundId,
      solved,
      hints: context.hints,
      difficulty: context.difficulty,
      where: context.where,
    }).then((result) => {
      if (!result.ok) {
        setSaveFailed(true);
        return;
      }
      setSaveFailed(false);
      if (result.data.recorded) setSaved({ roundId: context.roundId, xp: result.data.xp });
    });
  };

  const generate = useToolRequest<PuzzleFormValues, PuzzleResponse>({
    run: async (values) => unwrapAction(await tracked(generatePuzzleAction(withPlace(values), where))),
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
    PuzzleEvaluationRequest & { roundId: string; answer: string; context: RoundContext },
    RoundScoped<{ answer: string; evaluation: PuzzleEvaluationResponse; context: RoundContext }>
  >({
    run: async ({ roundId, answer, context, ...request }) => ({
      roundId,
      answer,
      context,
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
      // A right answer ends the puzzle: write it to the log.
      if (result.evaluation.is_correct) recordRound(result.context, true);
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
  const reveal = useToolRequest<
    PuzzleRevealRequest & { roundId: string; context: RoundContext; solvedBefore: boolean },
    RoundScoped<PuzzleRevealResponse & { context: RoundContext; solvedBefore: boolean }>
  >({
    run: async ({ roundId, context, solvedBefore, ...request }) => ({
      ...unwrapAction(await tracked(revealPuzzleSolutionAction(request))),
      roundId,
      context,
      solvedBefore,
    }),
    onSuccess: (result) => {
      round.setValue((current) => {
        if (!current || current.id !== result.roundId) return current;
        return {
          ...current,
          revealedSolution: result.solution,
          gaveUp: current.gaveUp || !current.attempts.some((attempt) => attempt.evaluation.is_correct),
        };
      });
      // Showing the answer before a correct one ends the puzzle as not solved.
      if (!result.solvedBefore) recordRound(result.context, false);
    },
  });

  const pageTop = useRef<HTMLDivElement>(null);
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
    setStopped(true);
    generate.cancel();
    evaluate.cancel();
    hint.cancel();
    reveal.cancel();
  };

  /** The round's facts as they are now. */
  const contextOf = (round: PuzzleRound): RoundContext => ({
    roundId: round.id,
    hints: round.hints.length,
    difficulty: difficultyPoint("puzzle", round.puzzle.difficulty_level ?? round.settings.difficulty_level) ?? 2,
    where,
  });

  const handleEvaluate = (answer: string) => {
    if (!current || !answer.trim()) return;
    const trimmed = answer.trim();
    round.setValue({ ...current, userAnswer: trimmed });
    setStopped(false);
    evaluate.execute({
      roundId: current.id,
      answer: trimmed,
      context: contextOf(current),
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
    reveal.execute({
      roundId: current.id,
      context: contextOf(current),
      solvedBefore: current.attempts.some((attempt) => attempt.evaluation.is_correct),
      sealed_solution: current.puzzle.sealed_solution,
    });
  };

  const handleNewPuzzle = () => {
    evaluate.reset();
    hint.reset();
    reveal.reset();
    archive(current);
    round.setValue(null);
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
    if (id === current?.id) return;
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
  }, [current?.id]);

  const savedNow = current && saved?.roundId === current.id ? saved : null;
  const solvedNow = current ? current.attempts.some((attempt) => attempt.evaluation.is_correct) : false;

  return (
    <LogicStage
      form={
        <>
          <LogicTopicNote />
          <LevelBoard
            form={persisted.form}
            rounds={rounds}
            suggested={suggestedLevel(rounds)}
            isPending={generate.isPending}
            disabled={busy}
            // With a puzzle open, the error shows beside it instead.
            error={current ? null : generate.error}
            onStart={startPuzzle}
          />
        </>
      }
      side={<PuzzleHistory past={pastRounds} current={current} disabled={busy} onResume={handleResume} />}
      footer={
        <>
          <div className="flex min-w-0 flex-col" aria-live="polite">
            <p className="text-muted-foreground">
              {current
                ? `Attempts ${current.attempts.length} · Hints ${current.hints.length}${solvedNow ? " · Solved" : ""}`
                : "Pick a level to start."}
            </p>
            {savedNow && <p className="text-xs text-muted-foreground">Saved to your log: up to +{savedNow.xp} XP, before the daily cap.</p>}
            {saveFailed && (
              <p role="alert" className="text-xs text-destructive">
                This puzzle could not be saved to your log, so it will not count yet.
              </p>
            )}
          </div>
          <DraftPlacement value={{ inline: true, focused: false }}>
            <DraftStatus status={persisted.status} onReset={handleNewPuzzle} onClear={handleNewPuzzle} confirmReset disabled={busy} />
          </DraftPlacement>
        </>
      }
    >
      <div ref={pageTop} className="scroll-mt-24 space-y-4">
        {!current ? (
          <>
            <p className="text-sm text-muted-foreground">Pick a level and your puzzle appears here.</p>
            <WarmUp />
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
    </LogicStage>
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
