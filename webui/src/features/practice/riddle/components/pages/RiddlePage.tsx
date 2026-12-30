// src/features/practice/riddle/components/pages/RiddlePage.tsx
// Adopted design (design-lab, 2026-12-30). Differs on purpose: no session list or ExplainerPageShell
// (opens straight on the last session), one focused riddle column with a session record beside it,
// level chips instead of a select, large riddle text, Enter checks the answer.
/**
 * Riddle Generator page: generate an adaptive riddle, answer it, ask for hints as needed,
 * and get feedback plus a thought-redirection nudge. Past riddles are kept in a local history.
 */
"use client";

import { useRef } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DraftPlacement, DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { SessionBar } from "@/features/sessions/components/session-bar";
import { trackSessionWork } from "@/features/sessions/components/tool-sessions";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { unwrapAction } from "@/lib/action-result";
import { cn } from "@/lib/utils";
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
    run: (values) => tracked(async () => unwrapAction(await generateRiddleAction(values))),
    onSuccess: (result) => {
      evaluate.cancel();
      hint.cancel();
      evaluate.reset();
      hint.reset();
      archiveCurrent(round.value);
      round.setValue({ riddle: result, attempts: [], userAnswer: "", hints: [] });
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
    RiddleEvaluationRequest & { riddleText: string; answer: string },
    { riddleText: string; answer: string; evaluation: RiddleEvaluationResponse }
  >({
    run: async ({ riddleText, answer, ...request }) => ({
      riddleText,
      answer,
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

  return (
    // With nothing on record yet, the one column sits in the middle.
    <div className={cn("mx-auto w-full space-y-4", hasRecord ? "max-w-6xl" : "max-w-3xl")}>
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Riddle Generator</h1>
        <div className="flex min-w-0 items-center gap-2">
          <SessionBar inline />
          <DraftPlacement value={{ inline: true, focused: false }}>
            <DraftStatus
              status={persisted.status}
              onReset={handleNewRiddle}
              onClear={handleNewRiddle}
              confirmReset
              disabled={busy}
            />
          </DraftPlacement>
        </div>
      </header>

      <div className={cn("grid items-start gap-4", hasRecord && "lg:grid-cols-[minmax(0,1fr)_20rem]")}>
        <div ref={stageRef} tabIndex={-1} className="min-w-0 scroll-mt-24 space-y-4 outline-none">
          {busy && (
            <div role="status" className="flex flex-wrap items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm font-medium">
              <Loader2 className="h-4 w-4 shrink-0 text-primary motion-safe:animate-spin" aria-hidden />
              <span className="min-w-0 flex-1">{busyLabel}</span>
              <Button type="button" variant="outline" className="h-11 sm:h-11 lg:h-8" onClick={stopWaiting}>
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
              <Disclosure className="bg-card" title="Change level or theme">
                {settings}
              </Disclosure>
            </>
          ) : (
            <>
              <section aria-labelledby="riddle_start" className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-6">
                <div className="space-y-1">
                  <h2 id="riddle_start" className="text-lg font-semibold">Think sideways</h2>
                  <p className="text-sm text-muted-foreground">
                    Crack a fresh riddle, take a hint only when stuck, and learn the twist you missed.
                  </p>
                </div>
                {settings}
              </section>
              <RiddleExample />
            </>
          )}
        </div>

        {hasRecord && (
          <aside aria-label="Your riddle record" className="min-w-0 space-y-4">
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
          </aside>
        )}
      </div>
    </div>
  );
}
