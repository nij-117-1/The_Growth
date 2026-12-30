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
import { VoiceTextarea } from "@/features/voice";
import { MarkdownContent } from "@/components/ui/markdown-content";
import {
  AlertTriangle,
  BadgeCheck,
  Clock,
  Loader2,
  MessageSquareText,
  RefreshCw,
  Sparkles,
  Trophy,
  Wand2,
} from "lucide-react";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { cn } from "@/lib/utils";
import type { ClarityAttempt, ClarityRound, GoldStandard } from "../../types";
import { compareAttempts } from "../../lib/compare";
import { countWords, targetWords } from "../../lib/words";
import { findFillers, markFillers } from "../../lib/cuts";
import { SpeakingTimer } from "../SpeakingTimer";
import { AnalysisDetails, ChangeSummary, CoachReport } from "./CoachReport";

function GoldStandardBlock({ gold }: { gold: GoldStandard }) {
  return (
    <div className="space-y-3 rounded-lg border border-success/20 bg-success/5 p-4">
      <p className="flex items-center gap-1.5 text-sm font-semibold">
        <Trophy className="h-4 w-4 text-success" />
        Model answer
        <span className="ml-auto text-xs font-normal text-muted-foreground">
          {gold.word_count} words · ~{gold.seconds}s
        </span>
      </p>
      <p className="text-xs text-muted-foreground">
        Written by the AI for this scenario. It is one good answer, not the only right one.
      </p>
      <div className="space-y-1.5">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Opening</p>
        <MarkdownContent size="compact" content={gold.opening} listen={false} className="text-sm italic" />
      </div>
      <MarkdownContent size="compact" content={gold.full_response} className="text-sm" />
      <ul className="list-disc space-y-1 pl-5 text-sm">
        {gold.why_ideal.map((item) => (
          <li key={item}><MarkdownContent size="compact" content={item} listen={false} className="text-sm" /></li>
        ))}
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
  // Sending the same words again would only spend a model call.
  const unchanged = Boolean(latest) && draft.trim() === latest?.response;
  const canSubmit = draft.trim().length > 0 && !unchanged && !isPending;

  const words = countWords(draft);
  const target = targetWords(scenario.ideal_length_seconds);
  const overTarget = target > 0 && words > target * 1.2;
  // Filler words are found on this device as the user types, so the cuts are visible before a model call.
  const fillers = findFillers(draft);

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

  const draftRef = useRef<HTMLDivElement>(null);
  const reviseAnswer = () => {
    const box = draftRef.current?.querySelector("textarea");
    box?.focus({ preventScroll: true });
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    draftRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
  };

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
      `**What to add:**\n${feedback.what_to_add.map((i) => `- ${i}`).join("\n") || "- nothing"}`,
      `**Say it like this:** ${feedback.rewrite_suggestion}`,
      latest.rewrite ? `## Tightened version\n\n${latest.rewrite.rewritten}` : "",
      gold ? `## Model answer\n\n${gold.full_response}` : "",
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
              <MarkdownContent size="compact" content={scenario.situation} listen={false} className="text-sm text-muted-foreground" />
              <p>
                <span className="font-medium">Characters:</span> {scenario.characters.join(", ")}
              </p>
              <div className="space-y-1">
                <p className="font-medium">Your goal:</p>
                <MarkdownContent size="compact" content={scenario.goal} listen={false} />
              </div>
              {scenario.constraints.length > 0 && (
                <ul className="list-disc space-y-1 pl-5">
                  {scenario.constraints.map((constraint) => (
                    <li key={constraint}><MarkdownContent size="compact" content={constraint} listen={false} className="text-sm" /></li>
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
              <MarkdownContent size="compact" content={scenario.prompt_to_user} listen={false} className="text-sm font-medium" />
            </div>
            <p className="text-xs text-muted-foreground">
              AI-generated situation.
            </p>
          </CardContent>
        </Card>

        <Card ref={draftRef}>
          <CardContent className="space-y-3 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {/* A real label, so the visible text is the accessible name of the box. */}
              <label htmlFor="clarity-response" className="text-sm font-semibold">
                {attempts.length > 0 ? "Try again, tighter" : "Your answer"}
              </label>
              {target > 0 && (
                <p
                  id="clarity-word-count"
                  className={cn("text-xs tabular-nums", overTarget ? "text-warning" : "text-muted-foreground")}
                >
                  {words} / about {target} words
                </p>
              )}
            </div>
            {overTarget && (
              <p className="text-xs text-warning">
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
                  ? "Cut what you can, then send it again…"
                  : "Say your point first…"
              }
              aria-describedby={target > 0 ? "clarity-word-count" : undefined}
              disabled={isPending}
              className="min-h-32 resize-y bg-transparent max-lg:text-base"
            />
            {draft.trim() && (
              <p className="text-xs text-muted-foreground" data-testid="clarity-fillers">
                {fillers.length === 0 ? (
                  "No filler words found."
                ) : (
                  <>
                    Filler words to cut:{" "}
                    <span className="font-medium text-foreground">
                      {fillers.map((item) => `${item.word} ×${item.count}`).join(", ")}
                    </span>
                    . Checked on this device, not by AI.
                  </>
                )}
              </p>
            )}
            {target > 0 && <SpeakingTimer key={attempts.length} targetSeconds={scenario.ideal_length_seconds} />}
            {/* Keyboard hint only: phones and tablets have no Ctrl or Cmd key. */}
            <p className="hidden text-xs text-muted-foreground lg:block">
              Press Ctrl+Enter (Cmd+Enter on Mac) to check.
            </p>
            {error && (
              <p role="alert" className="flex items-center gap-1.5 text-sm text-destructive">
                <AlertTriangle className="h-4 w-4" />
                {error}
              </p>
            )}
            {unchanged && !isPending && (
              <p className="text-xs text-muted-foreground">Change your answer to get new feedback.</p>
            )}
            <Button
              type="button"
              size="lg"
              disabled={!canSubmit}
              onClick={() => onEvaluate(draft)}
              className="h-11 w-full gap-2 sm:h-11 lg:h-9"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 motion-safe:animate-spin" />
                  Checking your answer…
                </>
              ) : attempts.length > 0 ? (
                <>
                  <RefreshCw className="h-4 w-4" />
                  Check it again
                </>
              ) : (
                <>
                  <BadgeCheck className="h-4 w-4" />
                  Check my answer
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
          <p className="hidden text-sm text-muted-foreground xl:block">Your feedback appears here.</p>
        )}

        {latest && (
          <div ref={feedbackRef} className="scroll-mt-4 space-y-4">
            <Card>
              <CardContent className="space-y-4 p-4 sm:p-5">
                <CoachReport
                  attempt={attempts.length}
                  scores={attempts.map((item) => item.evaluation.feedback.score)}
                  evaluation={latest.evaluation}
                  onRevise={reviseAnswer}
                />

                {previous && <ChangeSummary change={compareAttempts(previous, latest)} />}

                <Disclosure title="Your answer, filler words marked">
                  <p className="whitespace-pre-wrap break-words leading-relaxed">
                    {markFillers(latest.response).map((part, index) =>
                      part.filler ? (
                        <mark key={index} className="rounded bg-warning/20 px-0.5 text-foreground">
                          {part.text}
                        </mark>
                      ) : (
                        <span key={index}>{part.text}</span>
                      ),
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground">Marked on this device from a fixed list of filler words.</p>
                </Disclosure>

                <AnalysisDetails evaluation={latest.evaluation} />

                {latest.rewrite ? (
                  <Disclosure title="Your response, tightened" defaultOpen>
                    <p className="text-xs text-muted-foreground">
                      AI-written from your response. Check that it still says what you mean.
                    </p>
                    <MarkdownContent size="compact" content={latest.rewrite.rewritten} />
                    <p className="text-xs text-muted-foreground">
                      {latest.rewrite.original_words} → {latest.rewrite.new_words} words (
                      {Math.round(latest.rewrite.percent_reduced)}% reduced)
                    </p>
                    <ul className="list-disc space-y-1 pl-5">
                      {latest.rewrite.why_better.map((item) => (
                        <li key={item}><MarkdownContent size="compact" content={item} listen={false} className="text-sm" /></li>
                      ))}
                    </ul>
                  </Disclosure>
                ) : (
                  <div className="space-y-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="h-11 sm:h-11 gap-2 lg:h-8"
                      disabled={isRewritePending || isPending}
                      onClick={onRequestRewrite}
                    >
                      {isRewritePending ? <Loader2 className="h-4 w-4 motion-safe:animate-spin" /> : <Wand2 className="h-4 w-4" />}
                      {isRewritePending ? "Tightening your response…" : "Tighten my whole answer"}
                    </Button>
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
              <Disclosure title="Model answer">
                <GoldStandardBlock gold={gold} />
              </Disclosure>
            ) : (
              <div className="space-y-2">
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 sm:h-11 gap-2 lg:h-8"
                  disabled={isGoldPending || isPending}
                  onClick={onRequestGold}
                >
                  {isGoldPending ? <Loader2 className="h-4 w-4 motion-safe:animate-spin" /> : <Trophy className="h-4 w-4" />}
                  {isGoldPending ? "Writing an example…" : "Show a model answer"}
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
          <Button type="button" variant="outline" className="h-11 sm:h-11 gap-2 sm:ml-auto lg:h-8" onClick={onNewScenario}>
            <Sparkles className="h-4 w-4" />
            New situation
          </Button>
        </div>
      </div>
    </div>
  );
}
