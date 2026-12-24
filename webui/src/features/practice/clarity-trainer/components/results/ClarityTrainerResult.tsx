// src/features/practice/clarity-trainer/components/results/ClarityTrainerResult.tsx
/**
 * The scenario, the writing box (resubmit to re-evaluate the same scenario, with a live word count
 * and a speaking timer), and the coach feedback. On wide screens the feedback sits beside the
 * writing box. The tightened version and the gold standard are written only when asked for.
 */
"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { VoiceTextarea, ListenButton } from "@/features/voice";
import { MarkdownContent } from "@/components/ui/markdown-content";
import {
  AlertTriangle,
  ArrowRightLeft,
  BadgeCheck,
  Check,
  Clock,
  Loader2,
  MessageSquareText,
  RefreshCw,
  Scissors,
  Sparkles,
  Target,
  Trophy,
  Wand2,
} from "lucide-react";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { cn } from "@/lib/utils";
import type { ClarityAttempt, ClarityRound, CoachFeedback, GoldStandard } from "../../types";
import { compareAttempts, type AttemptChange } from "../../lib/compare";
import { countWords, targetWords } from "../../lib/words";
import { SpeakingTimer } from "../SpeakingTimer";

function ToneBar({ label, value, colorClass }: { label: string; value: number; colorClass: string }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium tabular-nums">{Math.round(value * 100)}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div className={cn("h-full rounded-full", colorClass)} style={{ width: `${value * 100}%` }} />
      </div>
    </div>
  );
}

function scoreTone(score: number): string {
  if (score >= 7) return "bg-success";
  if (score >= 4) return "bg-amber-500";
  return "bg-destructive";
}

function CoachFeedbackBlock({ feedback }: { feedback: CoachFeedback }) {
  return (
    <div className="space-y-4 rounded-lg border border-border bg-muted/40 p-4">
      <div className="flex items-center gap-3">
        <div className="flex items-baseline gap-1">
          <span className="text-3xl font-bold tabular-nums">{feedback.score}</span>
          <span className="text-sm text-muted-foreground">/ 10</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="h-2.5 overflow-hidden rounded-full bg-muted">
            <div className={cn("h-full rounded-full", scoreTone(feedback.score))} style={{ width: `${feedback.score * 10}%` }} />
          </div>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        AI feedback. The score rates how well this answers the scenario&apos;s goal, how clear it is, and whether it
        says no more than it needs to. It is an estimate, not a grade.
      </p>
      <MarkdownContent content={feedback.coach_message} listen={false} className="text-sm text-muted-foreground" />
      <ListenButton text={feedback.coach_message} label="coach feedback" className="h-11 sm:h-8" />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <p className="flex items-center gap-1.5 text-sm font-semibold">
            <Check className="h-4 w-4 text-success" /> What worked
          </p>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {feedback.what_worked.map((item) => (
              <li key={item}><MarkdownContent content={item} listen={false} className="text-sm" /></li>
            ))}
          </ul>
        </div>
        <div className="space-y-1">
          <p className="flex items-center gap-1.5 text-sm font-semibold">
            <Scissors className="h-4 w-4 text-destructive" /> What to cut
          </p>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {feedback.what_to_cut.map((item) => (
              <li key={item}><MarkdownContent content={item} listen={false} className="text-sm" /></li>
            ))}
          </ul>
        </div>
      </div>
      {feedback.what_to_add.length > 0 && (
        <div className="space-y-1">
          <p className="text-sm font-semibold">What to add</p>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {feedback.what_to_add.map((item) => (
              <li key={item}><MarkdownContent content={item} listen={false} className="text-sm" /></li>
            ))}
          </ul>
        </div>
      )}
      <div className="space-y-1.5 rounded-lg border border-primary/20 bg-primary/5 p-3">
        <p className="text-sm font-semibold">Make it punchier</p>
        <MarkdownContent content={feedback.rewrite_suggestion} listen={false} className="text-sm" />
        <ListenButton text={feedback.rewrite_suggestion} label="suggestion" className="h-11 sm:h-8" />
        <p className="pt-1 text-xs font-medium text-muted-foreground">Remember</p>
        <MarkdownContent content={feedback.one_principle} listen={false} className="text-xs italic text-muted-foreground" />
      </div>
    </div>
  );
}

function GoldStandardBlock({ gold }: { gold: GoldStandard }) {
  return (
    <div className="space-y-3 rounded-lg border border-success/20 bg-success/5 p-4">
      <p className="flex items-center gap-1.5 text-sm font-semibold">
        <Trophy className="h-4 w-4 text-success" />
        The gold standard
        <span className="ml-auto text-xs font-normal text-muted-foreground">
          {gold.word_count} words · ~{gold.seconds}s
        </span>
      </p>
      <p className="text-xs text-muted-foreground">
        Written by the AI for this scenario. It is one good answer, not the only right one.
      </p>
      <div className="space-y-1.5">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Opening</p>
        <MarkdownContent content={gold.opening} listen={false} className="text-sm italic" />
      </div>
      <MarkdownContent content={gold.full_response} className="text-sm" />
      <ul className="list-disc space-y-1 pl-5 text-sm">
        {gold.why_ideal.map((item) => (
          <li key={item}><MarkdownContent content={item} listen={false} className="text-sm" /></li>
        ))}
      </ul>
    </div>
  );
}

/** What changed between the previous attempt and the latest one. Computed from saved evaluations. */
function ChangeSummary({ change, from, to }: { change: AttemptChange; from: number; to: number }) {
  const scoreText = `${from} → ${to} (${change.scoreDelta >= 0 ? "+" : ""}${change.scoreDelta})`;
  const wordsText =
    change.wordsDelta === 0
      ? "same length"
      : `${change.wordsDelta > 0 ? "+" : ""}${change.wordsDelta} words (${change.wordsDelta < 0 ? "shorter" : "longer"})`;
  return (
    <div className="space-y-2 rounded-lg border border-border p-3 text-sm">
      <p className="flex items-center gap-1.5 font-semibold">
        <ArrowRightLeft className="h-4 w-4 text-primary" />
        What changed since the last attempt
      </p>
      <ul className="list-disc space-y-1 pl-5">
        <li>Score: {scoreText}</li>
        <li>Length: {wordsText}</li>
        <li>Filler words removed: {change.fillersRemoved.join(", ") || "none"}</li>
        <li>New filler words: {change.fillersAdded.join(", ") || "none"}</li>
        {change.redundantRemoved > 0 && <li>Redundant phrases removed: {change.redundantRemoved}</li>}
      </ul>
    </div>
  );
}

interface ClarityTrainerResultProps {
  round: ClarityRound;
  /** True while the latest response is being evaluated. */
  isPending: boolean;
  error: string | null;
  /** True while the tightened version of the latest response is being written. */
  isRewritePending: boolean;
  rewriteError: string | null;
  /** True while the gold-standard example is being written. */
  isGoldPending: boolean;
  goldError: string | null;
  onDraftChange: (draft: string) => void;
  onEvaluate: (response: string) => void;
  onRequestRewrite: () => void;
  onRequestGold: () => void;
  onNewScenario: () => void;
}

export function ClarityTrainerResult({
  round,
  isPending,
  error,
  isRewritePending,
  rewriteError,
  isGoldPending,
  goldError,
  onDraftChange,
  onEvaluate,
  onRequestRewrite,
  onRequestGold,
  onNewScenario,
}: ClarityTrainerResultProps) {
  const { scenario, draft, attempts, gold } = round;
  const latestIndex = attempts.length - 1;
  const latest: ClarityAttempt | null = latestIndex >= 0 ? attempts[latestIndex] : null;
  const previous: ClarityAttempt | null = latestIndex >= 1 ? attempts[latestIndex - 1] : null;
  const earlier = attempts.slice(0, Math.max(0, latestIndex)).map((attempt, index) => ({ attempt, number: index + 1 }));
  const canSubmit = draft.trim().length > 0 && !isPending;

  const words = countWords(draft);
  const target = targetWords(scenario.ideal_length_seconds);
  const overTarget = target > 0 && words > target * 1.2;

  // Below the wide-screen breakpoint the feedback sits under the writing box, so bring it into view
  // after each new attempt. Wide screens already show it beside the box, so they do not scroll.
  const feedbackRef = useRef<HTMLDivElement>(null);
  const seenCount = useRef(attempts.length);
  useEffect(() => {
    const before = seenCount.current;
    seenCount.current = attempts.length;
    if (attempts.length <= before || !feedbackRef.current) return;
    if (window.matchMedia("(min-width: 1280px)").matches) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    feedbackRef.current.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }, [attempts.length]);

  // Ctrl+Enter (Cmd+Enter on Mac) submits, as in the other forms.
  const handleDraftKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      if (canSubmit) onEvaluate(draft);
    }
  };

  const toText = () => {
    if (!latest) return "";
    const feedback = latest.evaluation.feedback;
    return [
      `# Say It Straight — ${scenario.title}`,
      `**Prompt:** ${scenario.prompt_to_user}`,
      `## Attempts\n\n${attempts
        .map((item, index) => `### Attempt ${index + 1} (${item.evaluation.feedback.score}/10)\n\n${item.response}`)
        .join("\n\n")}`,
      `**Score:** ${feedback.score}/10 — ${feedback.coach_message}`,
      `**What worked:**\n${feedback.what_worked.map((i) => `- ${i}`).join("\n")}`,
      `**What to cut:**\n${feedback.what_to_cut.map((i) => `- ${i}`).join("\n")}`,
      latest.rewrite ? `## Tightened version\n\n${latest.rewrite.rewritten}` : "",
      gold ? `## Gold standard\n\n${gold.full_response}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");
  };

  return (
    <div className="space-y-4 xl:grid xl:grid-cols-2 xl:items-start xl:gap-4 xl:space-y-0">
      <div className="min-w-0 space-y-4">
        <Card>
          <CardContent className="space-y-4 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-sm font-semibold capitalize">
                <MessageSquareText className="h-4 w-4 text-primary" />
                {scenario.title}
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-full border border-border px-2.5 py-0.5 text-xs font-medium capitalize text-muted-foreground">
                  {scenario.difficulty}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                  <Clock className="h-3 w-3" />~{scenario.ideal_length_seconds}s
                </span>
              </div>
            </div>
            <div className="space-y-2 text-sm">
              <MarkdownContent content={scenario.situation} listen={false} className="text-sm text-muted-foreground" />
              <p>
                <span className="font-medium">Characters:</span> {scenario.characters.join(", ")}
              </p>
              <div className="space-y-1">
                <p className="font-medium">Your goal:</p>
                <MarkdownContent content={scenario.goal} listen={false} />
              </div>
              {scenario.constraints.length > 0 && (
                <ul className="list-disc space-y-1 pl-5">
                  {scenario.constraints.map((constraint) => (
                    <li key={constraint}><MarkdownContent content={constraint} listen={false} className="text-sm" /></li>
                  ))}
                </ul>
              )}
              {(scenario.channel || scenario.audience || scenario.tone) && (
                <p className="flex flex-wrap gap-1.5 pt-1 text-xs capitalize">
                  {scenario.channel && <span className="rounded-full bg-muted px-2 py-0.5">{scenario.channel}</span>}
                  {scenario.audience && <span className="rounded-full bg-muted px-2 py-0.5">To: {scenario.audience}</span>}
                  {scenario.tone && <span className="rounded-full bg-muted px-2 py-0.5">Tone: {scenario.tone}</span>}
                </p>
              )}
            </div>
            <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm font-medium">
              <MarkdownContent content={scenario.prompt_to_user} listen={false} className="text-sm font-medium" />
            </div>
            <p className="text-xs text-muted-foreground">
              AI-generated scenario. Your responses are sent to your AI model to be evaluated.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {/* A real label, so the visible text is the accessible name of the box. */}
              <label htmlFor="clarity-response" className="text-sm font-semibold">
                {attempts.length > 0 ? "Revise and resubmit" : "Your response"}
              </label>
              {target > 0 && (
                <p
                  id="clarity-word-count"
                  className={cn("text-xs tabular-nums", overTarget ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground")}
                >
                  {words} / about {target} words
                </p>
              )}
            </div>
            {overTarget && (
              <p className="text-xs text-amber-600 dark:text-amber-400">
                Longer than the target. Look for what you can cut.
              </p>
            )}
            <VoiceTextarea
              id="clarity-response"
              value={draft}
              onChange={(event) => onDraftChange(event.target.value)}
              onKeyDown={handleDraftKeyDown}
              placeholder={
                attempts.length > 0
                  ? "Change your response, then resubmit to get a new evaluation…"
                  : "Write your response…"
              }
              aria-describedby={target > 0 ? "clarity-word-count" : undefined}
              disabled={isPending}
              className="min-h-32 resize-none bg-transparent"
            />
            {target > 0 && <SpeakingTimer key={attempts.length} targetSeconds={scenario.ideal_length_seconds} />}
            {/* Keyboard hint only: phones and tablets have no Ctrl or Cmd key. */}
            <p className="hidden text-xs text-muted-foreground lg:block">
              Press Ctrl+Enter (Cmd+Enter on Mac) to {attempts.length > 0 ? "re-evaluate" : "evaluate"}.
            </p>
            {error && (
              <p role="alert" className="flex items-center gap-1.5 text-sm text-destructive">
                <AlertTriangle className="h-4 w-4" />
                {error}
              </p>
            )}
            <Button
              type="button"
              size="lg"
              disabled={!canSubmit}
              onClick={() => onEvaluate(draft)}
              className="h-11 w-full gap-2"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analyzing response…
                </>
              ) : attempts.length > 0 ? (
                <>
                  <RefreshCw className="h-4 w-4" />
                  Resubmit and re-evaluate
                </>
              ) : (
                <>
                  <BadgeCheck className="h-4 w-4" />
                  Evaluate my response
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="min-w-0 space-y-4">
        {/* The running status and Stop button come from the page shell. This is the announcement once per evaluation. The full feedback card is not a live region. */}
        <p role="status" className="sr-only">
          {latest ? `Evaluation ready. Score ${latest.evaluation.feedback.score} of 10.` : ""}
        </p>

        {!latest && !isPending && (
          <p className="hidden text-sm text-muted-foreground xl:block">Your feedback appears here after you evaluate.</p>
        )}

        {latest && (
          <div ref={feedbackRef} className="scroll-mt-4 space-y-4">
            <Card>
              <CardContent className="space-y-4 p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-semibold">
                    Attempt {attempts.length}
                    {attempts.length > 1 ? ` of ${attempts.length}` : ""}
                  </span>
                  {attempts.length > 1 && (
                    <span className="text-xs text-muted-foreground">
                      Scores: {attempts.map((item) => item.evaluation.feedback.score).join(" → ")}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                  <span className="rounded-full border border-border px-2.5 py-0.5 capitalize">
                    {latest.evaluation.analysis.verbosity}
                  </span>
                  <span
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 capitalize",
                      latest.evaluation.analysis.clarity === "excellent" || latest.evaluation.analysis.clarity === "good"
                        ? "border-success/30 bg-success/10 text-success"
                        : "border-destructive/30 bg-destructive/10 text-destructive"
                    )}
                  >
                    Clarity: {latest.evaluation.analysis.clarity}
                  </span>
                  <span className="rounded-full border border-border px-2.5 py-0.5">
                    {latest.evaluation.analysis.word_count} words
                  </span>
                  {latest.evaluation.analysis.filler_words.length > 0 && (
                    <span className="rounded-full border border-border px-2.5 py-0.5">
                      {latest.evaluation.analysis.filler_words.length} filler word
                      {latest.evaluation.analysis.filler_words.length === 1 ? "" : "s"}
                    </span>
                  )}
                </div>

                <CoachFeedbackBlock feedback={latest.evaluation.feedback} />

                {previous && (
                  <ChangeSummary
                    change={compareAttempts(previous, latest)}
                    from={previous.evaluation.feedback.score}
                    to={latest.evaluation.feedback.score}
                  />
                )}

                <Disclosure title="Analysis">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <ToneBar label="Goal achievement" value={latest.evaluation.analysis.goal_achievement} colorClass="bg-success" />
                    <ToneBar label="Tone fit" value={latest.evaluation.analysis.tone_fit} colorClass="bg-primary" />
                  </div>
                  {latest.evaluation.analysis.filler_words.length > 0 && (
                    <p>
                      <span className="font-medium">Filler words:</span>{" "}
                      {latest.evaluation.analysis.filler_words.join(", ")}
                    </p>
                  )}
                  {latest.evaluation.analysis.redundant_phrases.length > 0 && (
                    <p>
                      <span className="font-medium">Redundant phrases:</span>{" "}
                      {latest.evaluation.analysis.redundant_phrases.join(", ")}
                    </p>
                  )}
                  <div className="space-y-1">
                    <p className="inline-flex items-center gap-1 font-medium">
                      <Target className="h-4 w-4 text-primary" /> Core message:
                    </p>
                    <MarkdownContent content={latest.evaluation.analysis.core_message} listen={false} />
                  </div>
                  <MarkdownContent content={latest.evaluation.analysis.scenario_fit_note} listen={false} className="text-xs italic text-muted-foreground" />
                </Disclosure>

                {latest.rewrite ? (
                  <Disclosure title="Your response, tightened" defaultOpen>
                    <p className="text-xs text-muted-foreground">
                      AI-written from your response. Check that it still says what you mean.
                    </p>
                    <MarkdownContent content={latest.rewrite.rewritten} />
                    <p className="text-xs text-muted-foreground">
                      {latest.rewrite.original_words} → {latest.rewrite.new_words} words (
                      {Math.round(latest.rewrite.percent_reduced)}% reduced)
                    </p>
                    <ul className="list-disc space-y-1 pl-5">
                      {latest.rewrite.why_better.map((item) => (
                        <li key={item}><MarkdownContent content={item} listen={false} className="text-sm" /></li>
                      ))}
                    </ul>
                  </Disclosure>
                ) : (
                  <div className="space-y-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="h-11 gap-2 sm:h-8"
                      disabled={isRewritePending || isPending}
                      onClick={onRequestRewrite}
                    >
                      {isRewritePending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
                      {isRewritePending ? "Tightening your response…" : "Write a full tightened version"}
                    </Button>
                    <p className="text-xs text-muted-foreground">
                      The tip above changes one thing. This rewrites the whole response.
                    </p>
                    {rewriteError && (
                      <p role="alert" className="flex items-center gap-1.5 text-sm text-destructive">
                        <AlertTriangle className="h-4 w-4" />
                        {rewriteError}
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {gold ? (
              <Disclosure title="The gold standard">
                <GoldStandardBlock gold={gold} />
              </Disclosure>
            ) : (
              <div className="space-y-2">
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 gap-2 sm:h-8"
                  disabled={isGoldPending || isPending}
                  onClick={onRequestGold}
                >
                  {isGoldPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trophy className="h-4 w-4" />}
                  {isGoldPending ? "Writing an example…" : "Show a gold-standard example"}
                </Button>
                {goldError && (
                  <p role="alert" className="flex items-center gap-1.5 text-sm text-destructive">
                    <AlertTriangle className="h-4 w-4" />
                    {goldError}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {earlier.length > 0 && (
          <Disclosure title={`Earlier attempts (${earlier.length})`}>
            <ol className="space-y-2">
              {earlier.map(({ attempt, number }) => (
                <li key={number} className="space-y-1 rounded-lg border border-border bg-muted/40 p-3">
                  <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                    <Sparkles className="h-3.5 w-3.5" />
                    Attempt {number} · {attempt.evaluation.feedback.score}/10
                  </p>
                  <p className="whitespace-pre-wrap break-words text-sm">{attempt.response}</p>
                </li>
              ))}
            </ol>
          </Disclosure>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {latest && <ResultActions filename="clarity-round" getText={toText} />}
          {/* Separated from the copy and download actions: it discards the scenario (confirmed first). */}
          <Button type="button" variant="outline" className="h-11 gap-2 sm:ml-auto sm:h-8" onClick={onNewScenario}>
            <Sparkles className="h-4 w-4" />
            New scenario
          </Button>
        </div>
      </div>
    </div>
  );
}
