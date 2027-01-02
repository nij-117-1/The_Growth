// src/features/practice/riddle/components/pages/RiddlePage.tsx
// Stage layout (docs/v3.2 design_standard.md, section 5), inside LogicGamesFrame. The riddle work is the
// same as before; the page adds the skill topic and level, the activity-log record, and the footer.
/**
 * Riddle Generator page: generate an adaptive riddle, answer it, ask for hints as needed,
 * and get feedback plus a thought-redirection nudge. Each finished riddle is written to the activity log.
 */
"use client";

import { useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DraftPlacement, DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { trackSessionWork, useSessions } from "@/features/sessions/components/tool-sessions";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { unwrapAction } from "@/lib/action-result";
import { difficultyFor, logicWhere, THINK_DIFFICULTY_FOR_LEVEL, type LogicWhere } from "@/features/practice/logic-games/lib/place";
import { difficultyPoint } from "@/features/practice/logic-games/lib/record";
import type { Difficulty } from "@/features/activity-log/types";
import { recordLogicRoundAction } from "@/features/practice/logic-games/actions/round";
import { LogicStage } from "@/features/practice/logic-games/components/LogicStage";
import { LogicTopicNote } from "@/features/practice/logic-games/components/LogicTopicNote";
import { generateRiddleAction, evaluateRiddleAction, riddleHintAction } from "../../actions";
import { archiveRound, isRoundSolved, riddleStats } from "../../lib/history";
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
import { RiddleResult } from "../results/RiddleResult";
import { RiddleHistory } from "../results/RiddleHistory";
import { RiddleSettings } from "../form/RiddleSettings";
import { RiddleExample } from "../form/RiddleExample";

const STORAGE_KEY = "practice.riddle.form.v1";
const ROUND_KEY = "practice.riddle.round.v2";
const HISTORY_KEY = "practice.riddle.history.v1";

const TOOL_ID = "practice.riddle";

/** Keeps the session from being switched while a model call is still writing into it. */
async function tracked<T>(work: () => Promise<T>): Promise<T> {
  const done = trackSessionWork(TOOL_ID);
  try {
    return await work();
  } finally {
    done();
  }
}

const DEFAULTS: RiddleFormValues = {
  field_of_interest: "",
  riddle_type: RANDOM_CHOICE,
  target_domain: RANDOM_CHOICE,
  difficulty_level: "intermediate",
};

/** What the page knows about a finished round, sent with an evaluation so the result can be logged. */
interface RoundContext {
  roundId: string;
  hints: number;
  difficulty: Difficulty;
  where: LogicWhere | null;
}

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

  // The session's skill and subskill. The server takes the topic from a subskill itself; the level sets difficulty.
  const session = useSessions();
  const places = session?.places ?? [];
  const place = session?.active.place ?? null;
  const where = logicWhere(place);
  const stageDifficulty = difficultyFor(place, places, THINK_DIFFICULTY_FOR_LEVEL);
  const withPlace = (values: RiddleFormValues): RiddleFormValues =>
    stageDifficulty ? { ...values, difficulty_level: stageDifficulty } : values;

  // The last round the log took, shown in the footer. Failures are said out loud, not hidden.
  const [saved, setSaved] = useState<{ roundId: string; xp: number } | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);

  /** Writes a finished round to the activity log. The server writes it once per round. */
  const recordRound = (context: RoundContext, solved: boolean) => {
    void recordLogicRoundAction({
      game: "riddle",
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

  // Archives the riddle on screen before it is replaced, so generating or resetting never loses it.
  const archiveCurrent = (current: RiddleRound | null) => {
    if (!current) return;
    history.setValue((previous) =>
      archiveRound(previous, current, new Date().toISOString(), crypto.randomUUID()),
    );
  };

  const generate = useToolRequest<RiddleFormValues, RiddleResponse>({
    run: (values) => tracked(async () => unwrapAction(await generateRiddleAction(withPlace(values), where))),
    onSuccess: (result) => {
      evaluate.cancel();
      hint.cancel();
      evaluate.reset();
      hint.reset();
      archiveCurrent(round.value);
      round.setValue({ id: crypto.randomUUID(), riddle: result, attempts: [], userAnswer: "", hints: [] });
      // The new riddle may have been asked for from further down the page: bring it into view.
      window.requestAnimationFrame(() => {
        stageRef.current?.focus({ preventScroll: true });
        stageRef.current?.scrollIntoView({ block: "nearest" });
      });
    },
  });
  // Each evaluation carries the riddle text and answer it was made for, so a reply that arrives
  // after a new riddle was generated is dropped instead of scored against the wrong round.
  const evaluate = useToolRequest<
    RiddleEvaluationRequest & { riddleText: string; answer: string; context: RoundContext | null },
    { riddleText: string; answer: string; evaluation: RiddleEvaluationResponse; context: RoundContext | null }
  >({
    run: async ({ riddleText, answer, context, ...request }) => ({
      riddleText,
      answer,
      context,
      evaluation: await tracked(async () => unwrapAction(await evaluateRiddleAction(request))),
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
      // A right answer ends the riddle: write it to the log (the server writes it once).
      if (result.evaluation.is_correct && result.context) recordRound(result.context, true);
    },
  });
  // Each hint request carries the riddle text it was asked for, so a hint that
  // returns after a new riddle was generated is dropped instead of applied to the wrong round.
  const hint = useToolRequest<RiddleHintRequest & { riddleText: string }, RiddleHintResponse & { riddleText: string }>({
    run: async ({ riddleText, ...request }) => ({
      ...(await tracked(async () => unwrapAction(await riddleHintAction(request)))),
      riddleText,
    }),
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
    stageRef.current?.scrollIntoView({ block: "nearest" });
  };

  const stageRef = useRef<HTMLDivElement>(null);

  /** The round's facts as they are now: its id, hints used, and the difficulty point it was made at. */
  const contextOf = (current: RiddleRound): RoundContext | null => {
    if (!current.id) return null;
    return {
      roundId: current.id,
      hints: current.hints?.length ?? 0,
      difficulty: difficultyPoint("riddle", current.riddle.difficulty_level) ?? 2,
      where,
    };
  };

  const handleEvaluate = (answer: string) => {
    const current = round.value;
    if (!current || !answer.trim()) return;
    const { riddle } = current;
    const trimmed = answer.trim();
    round.setValue({ ...current, userAnswer: trimmed });
    evaluate.execute({
      riddleText: riddle.riddle_text,
      answer: trimmed,
      context: contextOf(current),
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
    const giveUp = opening && !isRoundSolved(current);
    round.setValue({
      ...current,
      solutionVisible: opening,
      // Opening the solution before a correct answer counts as giving up.
      gaveUp: current.gaveUp || giveUp,
    });
    // Giving up ends the round: it is logged as not solved (20 XP for the work, no bonus).
    const context = contextOf(current);
    if (giveUp && context) recordRound(context, false);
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

  const current = round.value;
  const done = current ? isRoundSolved(current) || Boolean(current.gaveUp) : false;
  const stats = riddleStats(history.value, current);
  const hasRecord = stats.played > 0 || history.value.length > 0;
  const settings = (
    <RiddleSettings
      form={persisted.form}
      onSubmit={submitGenerate}
      isPending={generate.isPending}
      disabled={busy}
      // Once a riddle is finished, the error shows beside its "Next riddle" button instead.
      error={done ? null : generate.error}
      submitLabel={current ? "New riddle" : "Give me a riddle"}
    />
  );
  const savedNow = current?.id && saved?.roundId === current.id ? saved : null;

  return (
    <LogicStage
      form={
        <>
          <LogicTopicNote />
          <section aria-labelledby="riddle_start" className="space-y-4 rounded-xl border border-border bg-card p-4">
            <h2 id="riddle_start" className="text-base font-semibold">
              {current ? "Next riddle" : "Set up your riddle"}
            </h2>
            {settings}
          </section>
        </>
      }
      side={
        hasRecord ? (
          <>
            {stats.played > 0 && (
              <dl className="grid grid-cols-3 gap-2 rounded-xl border border-border bg-card p-3 text-center">
                {[
                  ["Played", stats.played],
                  ["Solved", stats.solved],
                  ["First try", stats.firstTry],
                ].map(([label, value]) => (
                  <div key={label} className="flex flex-col-reverse">
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="text-2xl font-bold tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {history.value.length > 0 && (
              <RiddleHistory entries={history.value} disabled={busy} onResume={handleResume} onClear={history.clear} />
            )}
          </>
        ) : undefined
      }
      footer={
        <>
          <div className="flex min-w-0 flex-col" aria-live="polite">
            <p className="text-muted-foreground">
              {current ? `Attempts ${current.attempts.length} · Hints ${current.hints?.length ?? 0}` : "Pick a level to start."}
            </p>
            {savedNow && (
              <p className="text-xs text-muted-foreground">
                Saved to your log: up to +{savedNow.xp} XP, before the daily cap.
              </p>
            )}
            {saveFailed && (
              <p role="alert" className="text-xs text-destructive">
                This riddle could not be saved to your log, so it will not count yet.
              </p>
            )}
          </div>
          <DraftPlacement value={{ inline: true, focused: false }}>
            <DraftStatus
              status={persisted.status}
              onReset={handleNewRiddle}
              onClear={handleNewRiddle}
              confirmReset
              disabled={busy}
            />
          </DraftPlacement>
        </>
      }
    >
      <div ref={stageRef} tabIndex={-1} className="min-w-0 scroll-mt-24 space-y-4 outline-none">
        {busy && (
          <div role="status" className="flex flex-wrap items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm font-medium">
            <Loader2 className="h-4 w-4 shrink-0 text-primary motion-safe:animate-spin" aria-hidden />
            <span className="min-w-0 flex-1">{busyLabel}</span>
            <Button type="button" variant="outline" className="h-11 sm:h-11 lg:h-9" onClick={stopWaiting}>
              Stop waiting
            </Button>
          </div>
        )}

        {!round.hydrated ? (
          <div role="status" aria-label="Loading your riddle" className="h-64 rounded-xl bg-muted/40 motion-safe:animate-pulse" />
        ) : current ? (
          <>
            <RiddleResult
              key={current.riddle.riddle_text}
              riddle={current.riddle}
              attempts={current.attempts}
              userAnswer={current.userAnswer}
              hints={current.hints ?? []}
              isPending={evaluate.isPending}
              error={evaluate.error}
              isHintPending={hint.isPending}
              hintError={hint.error}
              isGenerating={generate.isPending}
              generateError={generate.error}
              solutionVisible={Boolean(current.solutionVisible)}
              gaveUp={Boolean(current.gaveUp)}
              onAnswerChange={handleAnswerChange}
              onEvaluate={handleEvaluate}
              onRequestHint={handleHint}
              onToggleSolution={handleToggleSolution}
              onNextRiddle={handleNextRiddle}
            />
          </>
        ) : (
          <>
            <div className="space-y-1">
              <h2 className="text-lg font-semibold">Think sideways</h2>
              <p className="text-sm text-muted-foreground">
                Your riddle appears here. Crack it, take a hint only when stuck, and learn the twist you missed.
              </p>
            </div>
            <Disclosure className="bg-card" title="See an example riddle" defaultOpen>
              <RiddleExample />
            </Disclosure>
          </>
        )}
      </div>
    </LogicStage>
  );
}
