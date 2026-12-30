// src/features/practice/joke-coach/components/modes/PracticeMode.tsx
/**
 * Practice mode: a drill loop. The coach sets a drill, the user writes an attempt, the coach
 * scores it with feedback, and "Next drill" builds the next drill on the gaps. The user can
 * resubmit a revised attempt on the same drill before moving on.
 */
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ArrowRight, ChevronDown, Dumbbell } from "lucide-react";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { CustomSelectField, InputField, TextareaField } from "@/features/learning/explainer/components/fields";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { evaluatePracticeAttemptAction, practiceCoachAction } from "../../actions";
import { unwrapAction } from "@/lib/action-result";
import { tracked } from "../../lib/work";
import { useRevealOnPhone } from "../../../hooks/useRevealOnPhone";
import {
  PracticeCoachFormSchema,
  type JokeHandoff,
  type PracticeAttempt,
  type PracticeCoachFormValues,
  type PracticeCoachRequest,
  type PracticeCoachResponse,
  type PracticeEvaluateRequest,
  type PracticeSession,
} from "../../types";
import { practiceFocusOptions, skillLevelOptions } from "../../lib/options";
import { scoreChain } from "../../lib/trail";
import { cn } from "@/lib/utils";
import { AiLabel } from "../AiNotice";
import { ModeLayout } from "../ModeLayout";

// v2: the stored result is now a practice session (drill, round, attempts), not a bare drill.
const STORAGE_KEY = "practice.joke-coach.practice.v2";

const DEFAULTS: PracticeCoachFormValues = {
  current_skill_level: "random",
  practice_focus: "random",
  session_goal: "Write a tight five minutes of original material.",
};

interface AttemptJob {
  round: number;
  request: PracticeEvaluateRequest;
}

const startDrill = tracked(async (input: Parameters<typeof practiceCoachAction>[0]) =>
  unwrapAction(await practiceCoachAction(input)),
);
const scoreAttempt = tracked(async (input: Parameters<typeof evaluatePracticeAttemptAction>[0]) =>
  unwrapAction(await evaluatePracticeAttemptAction(input)),
);

export function PracticeMode({ incoming }: { incoming?: JokeHandoff | null }) {
  const persisted = usePersistedForm<PracticeCoachFormValues, PracticeSession>({
    schema: PracticeCoachFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const session = persisted.result;
  // A joke sent from another tab fills the joke field. Runs after the draft is restored.
  const { setValue } = persisted.form;
  useEffect(() => {
    if (incoming) setValue("user_joke", incoming.joke, { shouldDirty: true });
  }, [incoming, setValue]);
  // The attempt being written lives in the session, so a refresh keeps it.
  const attemptText = session?.draft ?? "";
  const setAttemptText = (draft: string) => {
    if (session) persisted.setResult({ ...session, draft });
  };

  // Starting a new session replaces the drill, its attempts, and any unsent attempt text.
  // When there is any of that to lose, the first tap asks for a second one.
  const [confirmReplace, setConfirmReplace] = useState(false);
  // Below lg the setup form is folded away while a session is open, so the drill has one main action.
  // It starts open when a joke was sent from another tab, so the joke is seen.
  const [setupOpen, setSetupOpen] = useState(Boolean(incoming));

  const start = useToolRequest<PracticeCoachFormValues, PracticeCoachResponse>({
    run: startDrill,
    onSuccess: (exercise) => {
      setConfirmReplace(false);
      setSetupOpen(false);
      persisted.setResult({ exercise, round: 1, attempts: [] });
    },
  });

  const nextDrill = useToolRequest<PracticeCoachRequest, PracticeCoachResponse>({
    run: startDrill,
    onSuccess: (exercise) => {
      if (!session) return;
      persisted.setResult({ exercise, round: session.round + 1, attempts: session.attempts });
    },
  });

  const attemptTool = useToolRequest<AttemptJob, PracticeAttempt>({
    run: async ({ round, request }) => ({
      round,
      drill_prompt: request.drill_prompt,
      attempt: request.attempt,
      feedback: await scoreAttempt(request),
    }),
    onSuccess: (entry) => {
      if (!session) return;
      persisted.setResult({ ...session, draft: "", attempts: [...session.attempts, entry] });
    },
  });

  // Fresh feedback is far below the drill, so bring it into view. A restored session does not scroll.
  const feedbackRef = useRevealOnPhone<HTMLDivElement>(attemptTool.data ? (session?.attempts.length ?? 0) : 0);

  const errors = persisted.form.formState.errors;
  const isBusy = start.isPending || attemptTool.isPending || nextDrill.isPending;
  const roundAttempts = session ? session.attempts.filter((item) => item.round === session.round) : [];
  const latest = roundAttempts.length > 0 ? roundAttempts[roundAttempts.length - 1] : null;
  const hasWorkToLose = Boolean(session && (session.attempts.length > 0 || session.draft?.trim()));

  const handleStart = (event: FormEvent<HTMLFormElement>) => {
    if (hasWorkToLose && !confirmReplace) {
      event.preventDefault();
      setConfirmReplace(true);
      return;
    }
    setConfirmReplace(false);
    void persisted.form.handleSubmit(start.execute)(event);
  };

  const stopWaiting = () => {
    start.cancel();
    attemptTool.cancel();
    nextDrill.cancel();
  };

  const handleSubmitAttempt = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const attempt = attemptText.trim();
    if (!session || !attempt) return;
    const values = persisted.form.getValues();
    const exercise = session.exercise;
    attemptTool.execute({
      round: session.round,
      request: {
        exercise_type: exercise.exercise_type,
        exercise_instructions: exercise.exercise_instructions,
        drill_prompt: exercise.drill_prompt,
        success_criteria: exercise.success_criteria,
        practice_joke: exercise.practice_joke ?? null,
        skill_level: values.current_skill_level,
        practice_focus: values.practice_focus,
        attempt,
      },
    });
  };

  const handleNextDrill = () => {
    if (!session || !latest) return;
    nextDrill.execute({
      ...persisted.form.getValues(),
      follow_up: {
        drill_prompt: session.exercise.drill_prompt,
        attempt: latest.attempt,
        score: latest.feedback.score,
        gaps: latest.feedback.gaps,
        next_focus: latest.feedback.next_focus,
      },
    });
  };

  return (
    <ModeLayout
      status={persisted.status}
      onReset={persisted.resetDraft}
      onClear={persisted.clearDraft}
      disabled={isBusy}
      onCancel={stopWaiting}
      announce={
        start.isPending
          ? "Building your drill."
          : attemptTool.isPending
            ? "Reading your attempt."
            : nextDrill.isPending
              ? "Building the next drill."
              : ""
      }
      resultFirst={Boolean(session)}
      resultVersion={session ? `${session.round}-${session.attempts.length}` : null}
      form={
        <>
        {session && (
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full justify-between sm:h-11 lg:hidden"
            aria-expanded={setupOpen}
            aria-controls="practice_setup"
            onClick={() => setSetupOpen((open) => !open)}
          >
            New session setup
            <ChevronDown className={cn("h-4 w-4", setupOpen && "rotate-180")} aria-hidden />
          </Button>
        )}
        <form
          id="practice_setup"
          onSubmit={handleStart}
          className={cn("space-y-4", session && !setupOpen && "max-lg:hidden")}
        >
          <InputField
            label="What do you want to get better at?"
            htmlFor="practice_goal"
            className="md:max-lg:h-11 md:max-lg:text-base"
            placeholder="What do you want to achieve in this session?"
            disabled={start.isPending}
            {...persisted.form.register("session_goal")}
            error={errors.session_goal?.message}
          />
          <TextareaField
            label="Your joke (optional)"
            htmlFor="practice_joke"
            className="md:max-lg:text-base"
            placeholder="Paste a joke to practice with, or leave blank for a generated one."
            disabled={start.isPending}
            {...persisted.form.register("user_joke")}
            error={errors.user_joke?.message}
          />
          <Disclosure title="Level and focus (optional)">
          <div className="grid gap-4 sm:grid-cols-2">
            <CustomSelectField
              label="Skill Level"
              name="current_skill_level"
              htmlFor="practice_level"
              control={persisted.form.control}
              options={skillLevelOptions}
              disabled={start.isPending}
              error={errors.current_skill_level?.message}
              placeholder="Choose a level"
              customPlaceholder="e.g. returning after a long break"
            />
            <CustomSelectField
              label="Practice Focus"
              name="practice_focus"
              htmlFor="practice_focus"
              control={persisted.form.control}
              options={practiceFocusOptions}
              disabled={start.isPending}
              error={errors.practice_focus?.message}
              placeholder="Choose a focus"
              customPlaceholder="e.g. callbacks, opening lines"
            />
          </div>
          </Disclosure>
          <FormActions
            isPending={start.isPending}
            error={start.error}
            submitLabel={
              confirmReplace
                ? "Yes, replace this session"
                : session
                  ? "Start a new session"
                  : "Start practice session"
            }
            submitPendingLabel="Building your drill…"
          />
          {confirmReplace && session && (
            <div className="space-y-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm">
              <p>
                This replaces drill {session.round}
                {session.attempts.length > 0
                  ? ` and its ${session.attempts.length} attempt${session.attempts.length === 1 ? "" : "s"}`
                  : ""}
                {session.draft?.trim() ? ", including the attempt you are writing" : ""}. This cannot be undone.
              </p>
              <Button type="button" variant="outline" className="h-11 sm:h-11 lg:h-9" onClick={() => setConfirmReplace(false)}>
                Keep current session
              </Button>
            </div>
          )}
        </form>
        </>
      }
      result={
        session ? (
          <Card>
            <CardContent className="space-y-4 p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary" className="tabular-nums">
                  Drill {session.round}
                </Badge>
                <Badge className="capitalize">{session.exercise.exercise_type}</Badge>
              </div>
              {session.attempts.length > 1 && (
                <p className="-mt-2 text-xs text-muted-foreground tabular-nums">
                  Scores so far: {scoreChain(session.attempts.map((item) => item.feedback.score), 0)}
                </p>
              )}
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Instructions</p>
                <MarkdownContent
                  content={session.exercise.exercise_instructions}
                  className="text-sm"
                  listen={false}
                  enableMath={false}
                />
              </div>
              {session.exercise.practice_joke && (
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-xs text-muted-foreground">Practice joke</p>
                  <p className="mt-1 text-sm">{session.exercise.practice_joke}</p>
                </div>
              )}
              <div className="rounded-lg border border-primary/20 bg-primary/5 p-3">
                <p className="text-xs font-medium text-primary">Drill prompt</p>
                <MarkdownContent
                  content={session.exercise.drill_prompt}
                  className="mt-0.5 text-sm"
                  listen={false}
                  enableMath={false}
                />
              </div>

              <details className="group rounded-md border p-3">
                <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium lg:min-h-0">
                  Success criteria and next steps
                  <span className="ml-auto text-xs font-normal text-muted-foreground group-open:hidden">
                    Check before you submit
                  </span>
                </summary>
                <div className="mt-3 space-y-3">
                  <div>
                    <p className="mb-1 text-sm font-medium">Success criteria</p>
                    <ul className="list-inside list-disc space-y-0.5 text-sm text-muted-foreground">
                      {session.exercise.success_criteria.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="mb-1 text-sm font-medium">Next steps</p>
                    <ul className="list-inside list-decimal space-y-0.5 text-sm text-muted-foreground">
                      {session.exercise.next_steps.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </details>
              <AiLabel />

              <form onSubmit={handleSubmitAttempt} className="space-y-3">
                <TextareaField
                  label="Your attempt"
                  htmlFor="practice_attempt"
                  className="md:max-lg:text-base"
                  placeholder="Write your attempt at this drill. Ctrl+Enter submits."
                  value={attemptText}
                  onChange={(event) => setAttemptText(event.target.value)}
                  maxLength={5000}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
                      event.preventDefault();
                      event.currentTarget.form?.requestSubmit();
                    }
                  }}
                  disabled={attemptTool.isPending}
                />
                <FormActions
                  isPending={attemptTool.isPending}
                  disabled={!attemptText.trim()}
                  error={attemptTool.error}
                  submitLabel={latest ? "Submit revised attempt" : "Submit attempt for feedback"}
                  submitPendingLabel="Reading your attempt…"
                />
              </form>

              <p role="status" className="sr-only">
                {latest
                  ? `Feedback ready: score ${latest.feedback.score} out of 10.`
                  : session
                    ? `Drill ${session.round} ready.`
                    : ""}
              </p>

              {latest && (
                <div ref={feedbackRef} className="scroll-mt-20">
                  <AttemptFeedback entry={latest} number={roundAttempts.length} />
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                <p className="text-xs text-muted-foreground">
                  {latest
                    ? "The next drill builds on this feedback and uses your current settings."
                    : "Submit an attempt to unlock the next drill."}
                </p>
                <Button
                  type="button"
                  onClick={handleNextDrill}
                  disabled={!latest || isBusy}
                  className="h-11 gap-1.5 max-sm:w-full sm:h-11 lg:h-9"
                >
                  {nextDrill.isPending ? "Building next drill…" : "Next drill"}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Button>
              </div>
              {nextDrill.error && (
                <p role="alert" className="text-sm text-destructive">
                  {nextDrill.error}
                </p>
              )}

              {session.attempts.length > 0 && (
                <details className="group rounded-md border p-3">
                  <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium lg:min-h-0">
                    All attempts ({session.attempts.length})
                  </summary>
                  <ol className="mt-3 space-y-3 text-sm">
                    {session.attempts.map((item, index) => (
                      <li key={index} className="space-y-1 border-l-2 pl-3">
                        <p className="text-xs text-muted-foreground">
                          Drill {item.round} · score {item.feedback.score}/10
                        </p>
                        <p className="whitespace-pre-line break-words">{item.attempt}</p>
                      </li>
                    ))}
                  </ol>
                </details>
              )}
            </CardContent>
          </Card>
        ) : (
          <EmptyResult
            icon={Dumbbell}
            title="No session yet"
            description='Describe a goal, such as "tighten my opening", and the coach sets a drill. Write an attempt, get feedback, then move to the next drill.'
          />
        )
      }
    />
  );
}

function AttemptFeedback({ entry, number }: { entry: PracticeAttempt; number: number }) {
  const { feedback } = entry;
  return (
    <div className="space-y-3 rounded-lg border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium">Feedback on attempt {number}</p>
        <Badge variant="outline" className="tabular-nums">
          Score {feedback.score}/10
        </Badge>
      </div>
      <MarkdownContent content={feedback.feedback} className="text-sm" enableMath={false} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg bg-muted/50 p-3">
          <p className="text-xs font-medium text-muted-foreground">Working</p>
          <ul className="mt-1 list-inside list-disc space-y-0.5 text-sm">
            {feedback.strengths.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-lg bg-muted/50 p-3">
          <p className="text-xs font-medium text-muted-foreground">Gaps</p>
          <ul className="mt-1 list-inside list-disc space-y-0.5 text-sm">
            {feedback.gaps.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
      <div className="rounded-lg border border-primary/20 bg-primary/5 p-3">
        <p className="text-xs font-medium text-primary">Focus next</p>
        <MarkdownContent
          content={feedback.next_focus}
          className="mt-0.5 text-sm"
          listen={false}
          enableMath={false}
        />
      </div>
      <AiLabel />
    </div>
  );
}
