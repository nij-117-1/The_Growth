// src/features/learning/memory-questions/components/QuizPage.tsx
/**
 * Memory quiz. The due queue shows only questions that are ready now. When nothing is due
 * the learner sees "You're caught up" with the next review time, and can practise early:
 * that mode uses only questions that are not due yet, and it never mixes into the due queue.
 *
 * The learner recalls the answer (and may type it), reveals it, then marks it knew or missed.
 * A typed answer only suggests a mark (lib/compare.ts); the learner decides. Counts for
 * this tab's session (knew, missed, skipped) are kept in sessionStorage and shown when the
 * queue runs out.
 *
 * Grading safety: the card is removed as soon as an answer is given, so an answered question
 * can never be graded again. Recording and picking the next question is one server step.
 * A failed step is shown with a Retry action that repeats only that step. A retried answer
 * carries the same attemptId, so it is never recorded twice.
 */
"use client";

import { unwrap } from "@/features/learning/memory-helper/lib/action-result";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { AlertTriangle, Check, Eye, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Textarea } from "@/components/ui/textarea";
import { answerAndPickNextAction, loadQuestionBankAction, pickQuizQuestionAction } from "../actions/crud";
import { suggestGrade } from "../lib/compare";
import { bumpQuizSession, EMPTY_SESSION, QUIZ_SESSION_KEY, readQuizSession, resetQuizSession, type QuizSessionCounts } from "../lib/quiz-session";
import { useSubjectStorageKey } from "@/features/master-subject/components/subject-scope-provider";
import type { MemoryQuestion, QuizMode, QuizPick, QuizPickParams } from "../types";
import { CaughtUpPanel, EarlyDonePanel, SessionSummary } from "./QuizStates";
import { summariseTopics, type TopicSummary } from "../../memory-quiz/lib/topics";
import { QuizTopicChooser } from "../../memory-quiz/components/QuizTopicChooser";
import { QuizRoundBar } from "../../memory-quiz/components/QuizRoundBar";
import { QuizEmpty } from "../../memory-quiz/components/QuizEmpty";

/** The step that failed, so Retry repeats only that step with the same inputs. */
type RetryStep =
  | { kind: "answer"; question: MemoryQuestion; correct: boolean; attemptId: string; next: QuizPickParams }
  | { kind: "pick"; next: QuizPickParams; countSkip: boolean };

/** Elements where typing happens. Shortcuts must not fire inside them. */
const TEXT_ENTRY_SELECTOR =
  "input, textarea, select, [contenteditable]:not([contenteditable='false']), [role='textbox'], [role='combobox'], [role='searchbox']";

function messageOf(err: unknown, fallback: string): string {
  return err instanceof Error ? err.message : fallback;
}

function newAttemptId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  // crypto.randomUUID is only available in secure contexts (HTTPS or localhost).
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

// Adopted design (design-lab, 2026-12-30). Differs on purpose: a topic chooser with due counts sits above the
// quiz (no URL editing or Question Bank detour to quiz one topic), a round bar shows this round's
// knew, missed and skipped, and an empty bank shows a worked example instead of a dead end.
// The rest of the flow (reveal, typed answer, grading safety, keys) is unchanged.
export function QuizPage({ topic, initialBank }: { topic?: string; initialBank: TopicSummary }) {
  // Topic counts start from the server page and are re-read after each answer, so they match the status line.
  const [bank, setBank] = useState<TopicSummary>(initialBank);
  const bankRequest = useRef(0);
  const [pick, setPick] = useState<QuizPick | null>(null);
  const [revealed, setRevealed] = useState(false);
  // Optional answer typed before the reveal. Cleared when the next card loads.
  const [typed, setTyped] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mode, setMode] = useState<QuizMode>("due");
  // Questions shown in this early-practice run. They do not come back until the run restarts.
  const [earlySeen, setEarlySeen] = useState<string[]>([]);
  const [session, setSession] = useState<QuizSessionCounts>(EMPTY_SESSION);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState<RetryStep | null>(null);
  const quizKey = useSubjectStorageKey()(QUIZ_SESSION_KEY);
  const [isPending, startTransition] = useTransition();
  // Synchronous guard: blocks a second grade or skip before React re-renders.
  const inFlight = useRef(false);
  // Focus moves to the question after grading or skipping, and to the answer after reveal.
  // Without this, the button that had focus is removed and focus falls back to <body>.
  const questionRef = useRef<HTMLHeadingElement>(null);
  const answerLabelRef = useRef<HTMLParagraphElement>(null);
  const focusQuestionNext = useRef(false);

  const current = pick?.kind === "question" ? pick.question : null;
  const currentId = current?.id ?? null;

  useEffect(() => {
    if (currentId && focusQuestionNext.current) {
      focusQuestionNext.current = false;
      questionRef.current?.focus();
    }
  }, [currentId]);

  useEffect(() => {
    if (revealed) answerLabelRef.current?.focus();
  }, [revealed]);

  // Re-reads the bank for the topic chooser. Not awaited, so the next card is not delayed. An older reply never overwrites a newer one.
  const refreshBank = useCallback(() => {
    const request = ++bankRequest.current;
    loadQuestionBankAction()
      .then(({ questions, asOf }) => {
        if (request === bankRequest.current) setBank(summariseTopics(questions, asOf));
      })
      .catch(() => {
        // Keep the counts already shown. The quiz itself does not depend on them.
      });
  }, []);

  // Runs one server step and shows its result. Runs inside a transition.
  const execute = useCallback(async (step: RetryStep) => {
    try {
      if (step.kind === "answer") {
        const next = unwrap(await answerAndPickNextAction({
          attemptId: step.attemptId,
          id: step.question.id,
          correct: step.correct,
          next: step.next,
        }));
        setSession(bumpQuizSession(quizKey, step.correct ? "knew" : "missed"));
        setPick(next);
      } else {
        const next = unwrap(await pickQuizQuestionAction(step.next));
        if (step.countSkip) setSession(bumpQuizSession(quizKey, "skipped"));
        setPick(next);
      }
      setRevealed(false);
      setTyped("");
      refreshBank();
    } catch (err) {
      setError(
        messageOf(
          err,
          step.kind === "answer" ? "Could not save your answer. Please try again." : "Could not load the next question.",
        ),
      );
      setRetry(step);
    }
  }, [quizKey, refreshBank]);

  const run = useCallback(
    (step: RetryStep) => {
      if (inFlight.current) return;
      inFlight.current = true;
      setError(null);
      setRetry(null);
      startTransition(async () => {
        try {
          await execute(step);
        } finally {
          inFlight.current = false;
        }
      });
    },
    [execute],
  );

  // Loads the first due question once on mount.
  const runLoad = useCallback(() => {
    startTransition(async () => {
      try {
        const next = unwrap(await pickQuizQuestionAction({ mode: "due", excludeId: null, skipIds: [], label: topic }));
        setSession(readQuizSession(quizKey));
        setPick(next);
      } catch (err) {
        setLoadError(messageOf(err, "Could not load a question."));
      } finally {
        setLoaded(true);
      }
    });
  }, [topic, quizKey]);

  useEffect(() => {
    runLoad();
  }, [runLoad]);

  function loadFirst() {
    if (isPending) return;
    setLoadError(null);
    setLoaded(false);
    setMode("due");
    runLoad();
  }

  function startEarly() {
    if (isPending || inFlight.current) return;
    setMode("early");
    setEarlySeen([]);
    setPick(null);
    setRevealed(false);
    run({ kind: "pick", countSkip: false, next: { mode: "early", excludeId: null, skipIds: [], label: topic } });
  }

  function backToDue() {
    if (isPending || inFlight.current) return;
    setMode("due");
    setEarlySeen([]);
    setPick(null);
    setRevealed(false);
    run({ kind: "pick", countSkip: false, next: { mode: "due", excludeId: null, skipIds: [], label: topic } });
  }

  const answer = useCallback(
    (correct: boolean) => {
      if (!current || inFlight.current) return;
      const asked = current;
      // Early runs remember each question shown, so none repeats. The due queue uses only excludeId.
      const seen = mode === "early" ? [...earlySeen, asked.id] : [];
      setEarlySeen(seen);
      setPick(null);
      setRevealed(false);
      focusQuestionNext.current = true;
      run({
        kind: "answer",
        question: asked,
        correct,
        attemptId: newAttemptId(),
        next: { mode, excludeId: asked.id, skipIds: seen, label: topic },
      });
    },
    [current, mode, earlySeen, run, topic],
  );

  function skip() {
    if (!current || inFlight.current) return;
    const asked = current;
    const seen = mode === "early" ? [...earlySeen, asked.id] : [];
    setEarlySeen(seen);
    setPick(null);
    setRevealed(false);
    focusQuestionNext.current = true;
    run({ kind: "pick", countSkip: true, next: { mode, excludeId: asked.id, skipIds: seen, label: topic } });
  }

  function retryLast() {
    if (!retry) return;
    run(retry);
  }

  function startNewSession() {
    setSession(resetQuizSession(quizKey));
  }

  // Keyboard review loop: Space or S shows the answer, then K (knew it) or M (missed it).
  // Ignored while typing or when a button or link has focus, so native activation still works.
  useEffect(() => {
    if (!current || isPending) return;
    function onKey(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target instanceof Element ? event.target : null;
      if (target && (target.closest(TEXT_ENTRY_SELECTOR) || ["BUTTON", "A"].includes(target.tagName))) return;
      const key = event.key.toLowerCase();
      if (!revealed && (key === " " || key === "s")) {
        event.preventDefault();
        setRevealed(true);
      } else if (revealed && key === "k") {
        event.preventDefault();
        answer(true);
      } else if (revealed && key === "m") {
        event.preventDefault();
        answer(false);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, revealed, isPending, answer]);

  const answered = session.knew + session.missed;
  const score = answered ? Math.round((session.knew / answered) * 100) : 0;
  const practising = mode === "early";
  const suggestion = revealed && current ? suggestGrade(typed, current.answer) : null;

  /** Shown when there is no question: caught up, early practice finished, or an empty bank. */
  function renderNoQuestion() {
    const summary = <SessionSummary counts={session} disabled={isPending} onReset={startNewSession} />;
    if (pick?.kind === "caught-up") {
      return (
        <div className="space-y-4">
          <CaughtUpPanel nextDueAt={pick.nextDueAt} disabled={isPending} onPractise={startEarly} />
          {summary}
        </div>
      );
    }
    if (pick?.kind === "early-done") {
      return (
        <div className="space-y-4">
          <EarlyDonePanel disabled={isPending} onBack={backToDue} />
          {summary}
        </div>
      );
    }
    return (
      <div className="space-y-4">
        <QuizEmpty bankEmpty={bank.total === 0} topic={topic} />
        {summary}
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 max-md:space-y-4">
      <header className="flex flex-col gap-3 max-md:flex-row max-md:items-start max-md:justify-between sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Memory Quiz</h1>
          <p className="text-sm text-muted-foreground max-md:hidden">Recall the answer in your head first, then reveal it to check.</p>
          </div>
        <Button asChild variant="outline" className="h-11 sm:h-11 md:h-9">
          <Link href="/remember/memory-questions">Question Bank</Link>
        </Button>
      </header>

      <QuizTopicChooser summary={bank} active={topic} />

      <div className="space-y-2">
        <p className="text-sm text-muted-foreground" role="status">
          {pick?.kind === "question" && !practising && <span className="font-medium text-foreground">{pick.dueLeft} due. </span>}
          This session: {session.knew} knew, {session.missed} missed, {session.skipped} skipped
          {answered > 0 && ` (${score}% recalled)`}
        </p>
        <QuizRoundBar counts={session} />
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>{error}</span>
        </div>
      )}

      {/* Persistent live region: announces each new question, even though the card itself is replaced. */}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {current ? `Question: ${current.question}` : ""}
      </div>

      {loadError ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <AlertTriangle className="h-8 w-8 text-destructive/70" aria-hidden />
            <p className="text-sm font-medium">Could not load your questions</p>
            <p className="max-w-sm text-sm text-muted-foreground">{loadError}</p>
            <Button type="button" className="h-11 sm:h-11 md:h-9" disabled={isPending} onClick={loadFirst}>
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : !loaded || (isPending && !current) ? (
        <Card>
          <CardContent role="status" className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            Choosing a question…
          </CardContent>
        </Card>
      ) : !current && retry ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <p className="text-sm text-muted-foreground">
              {retry.kind === "answer" ? "Your answer was not saved yet." : "Your progress is saved."}
            </p>
            <Button type="button" className="h-11 sm:h-11 md:h-9" disabled={isPending} onClick={retryLast}>
              {retry.kind === "answer" ? "Save answer again" : "Load next question"}
            </Button>
            {retry.kind === "answer" && (
              <Button
                type="button"
                variant="ghost"
                className="h-11 sm:h-11 md:h-9"
                disabled={isPending}
                onClick={() => run({ kind: "pick", countSkip: false, next: retry.next })}
              >
                Continue without saving
              </Button>
            )}
          </CardContent>
        </Card>
      ) : !current ? (
        renderNoQuestion()
      ) : (
        <div className="space-y-3">
          {practising && (
            <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted/40 p-3 text-sm sm:flex-row sm:items-center sm:justify-between">
              <p className="text-muted-foreground">
                Practising early: these are not due yet. A correct answer does not move their next review.
              </p>
              <Button type="button" variant="outline" className="h-11 shrink-0 sm:h-11 md:h-9" disabled={isPending} onClick={backToDue}>
                Back to due questions
              </Button>
            </div>
          )}
          <Card aria-busy={isPending} className="max-md:overflow-visible">
            <CardContent className="space-y-5 p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary">{current.label}</Badge>
                {current.questionType && <Badge variant="outline">{current.questionType}</Badge>}
                {practising && <Badge variant="outline">Early</Badge>}
              </div>
              <h2 ref={questionRef} tabIndex={-1} className="break-words text-lg font-semibold leading-snug outline-none sm:text-xl">
                {current.question}
              </h2>

              {revealed ? (
                <div className="space-y-4">
                  <div className={typed.trim() ? "grid gap-3 sm:grid-cols-2" : undefined}>
                  {typed.trim() && (
                    <div className="min-w-0 rounded-lg border border-border p-4">
                      <p className="text-xs font-medium text-muted-foreground">Your answer</p>
                      <p className="mt-1 whitespace-pre-wrap break-words text-sm">{typed}</p>
                    </div>
                  )}
                  <div className="min-w-0 rounded-lg border bg-muted/40 p-4">
                    <p ref={answerLabelRef} tabIndex={-1} className="text-xs font-medium text-muted-foreground outline-none">
                      Answer
                    </p>
                    <div className="mt-1 min-w-0 break-words">
                      <MarkdownContent content={current.answer} listen={false} />
                    </div>
                  </div>
                  </div>
                  {suggestion && (
                    <p role="status" className="text-sm text-muted-foreground">
                      Suggestion from a simple text match: {suggestion === "knew" ? "you knew it" : "you missed it"}. You decide.
                    </p>
                  )}
                  <div className="grid gap-2 max-md:grid-cols-2 sm:grid-cols-2 max-md:sticky max-md:bottom-0 max-md:z-10 max-md:bg-card max-md:py-2 max-md:pb-[max(0.5rem,env(safe-area-inset-bottom))]">
                    <Button type="button" variant={suggestion === "missed" ? "default" : "outline"} className="h-12 gap-2" disabled={isPending} onClick={() => answer(false)}>
                      <X className="h-4 w-4" aria-hidden />
                      I missed it
                    </Button>
                    <Button type="button" variant={suggestion === "missed" ? "outline" : "default"} className="h-12 gap-2" disabled={isPending} onClick={() => answer(true)}>
                      <Check className="h-4 w-4" aria-hidden />
                      I knew it
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                <div className="space-y-1.5">
                  <label htmlFor="quiz-typed-answer" className="text-sm font-medium">
                    Your answer (optional)
                  </label>
                  <Textarea
                    id="quiz-typed-answer"
                    rows={2}
                    maxLength={2000}
                    value={typed}
                    disabled={isPending}
                    aria-describedby="quiz-typed-answer-hint"
                    onChange={(event) => setTyped(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
                      event.preventDefault();
                      setRevealed(true);
                    }}
                  />
                  <p id="quiz-typed-answer-hint" className="text-xs text-muted-foreground">
                    Enter shows the answer. Shift+Enter adds a line. It is not saved or sent anywhere.
                  </p>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between max-md:sticky max-md:bottom-0 max-md:z-10 max-md:bg-card max-md:py-2 max-md:pb-[max(0.5rem,env(safe-area-inset-bottom))]">
                  <Button type="button" className="h-12 gap-2" disabled={isPending} onClick={() => setRevealed(true)}>
                    <Eye className="h-4 w-4" aria-hidden />
                    Show answer
                  </Button>
                  <Button type="button" variant="ghost" className="h-11 sm:h-11 md:h-9" disabled={isPending} onClick={skip}>
                    Skip for now
                  </Button>
                </div>
                </>
              )}
              <p className="hidden text-xs text-muted-foreground sm:block">
                {revealed ? "Keys: K = knew it, M = missed it" : "Keys: Space or S = show answer"}
              </p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
