/**
 * One translation challenge: the source line, the learner's attempt, AI corrections, and a
 * reference answer. The cultural tip appears after checking or revealing, so it gives nothing away.
 * A three-step strip and one next-action line say what to do now (translate, check, improve).
 */
"use client";

import { useRef, useState } from "react";
import { AlertTriangle, Check, Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { VoiceTextarea } from "@/features/voice";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { cn } from "@/lib/utils";
import { challengeCheckAction } from "../../actions/challenge";
import { directionLabel } from "../../lib/options";
import { challengeMistake } from "../../lib/mistakes";
import { remember } from "../../lib/remember";
import { CHALLENGE_STEPS, challengeFlow } from "../../lib/challenge-flow";
import { useToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";
import { ATTEMPT_MAX, directions, type ChallengeResult, type Direction } from "../../types";
import { ListenButton } from "@/features/voice/components/ListenButton";
import { showOnPhone } from "../quiz/QuizNav";

type Progress = NonNullable<ChallengeResult["progress"]>;

const VERDICTS = {
  correct: { label: "Correct", style: "border-success/30 bg-success/5" },
  close: { label: "Close. A few things to fix.", style: "border-border bg-muted/50" },
  incorrect: { label: "Not yet. See the notes below.", style: "border-destructive/30 bg-destructive/5" },
} as const;

interface Props {
  result: ChallengeResult;
  onProgress: (change: (current: Progress) => Progress) => void;
  /** Starts the next challenge with the same settings. */
  onNext: () => void;
}

export function TranslationChallengeResult({ result, onProgress, onNext }: Props) {
  const [checking, setChecking] = useState(false);
  const { targetLanguage } = useToolLanguagePair();
  const [error, setError] = useState<string | null>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const answerRef = useRef<HTMLDivElement>(null);
  const { attempt, revealed, feedback, checkedAttempt } = result.progress ?? { attempt: "", revealed: false };
  const direction = directions.find((item) => item === result.test_type) as Direction | undefined;
  const target = result.pair?.target;
  // The source is in the native language only when translating into the target language.
  const sourceLanguage = direction === "translate_to_target" ? result.pair?.native : target;
  const outdated = Boolean(feedback) && checkedAttempt !== attempt.trim();
  const canCheck = Boolean(direction) && attempt.trim() !== "" && !checking && (!feedback || outdated);
  const flow = challengeFlow({ attempt, checkedAttempt, verdict: feedback?.verdict });

  const check = async () => {
    if (!canCheck || !direction) return;
    const submitted = attempt.trim();
    setChecking(true);
    setError(null);
    try {
      const response = await challengeCheckAction({
        direction,
        source_text: result.source_text,
        correct_reference: result.correct_reference,
        user_answer: submitted,
      });
      if (!response.ok) setError(response.error);
      else {
        onProgress((current) => ({ ...current, feedback: response.data, checkedAttempt: submitted }));
        showOnPhone(() => feedbackRef.current, "nearest");
        if (!target || target === targetLanguage) void remember([challengeMistake(result, submitted, response.data)]);
      }
    } catch {
      setError("Could not check your attempt. It is still here, so try again.");
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-3 p-4 sm:p-5">
          <ol aria-label="Challenge steps" className="grid grid-cols-3 gap-2 text-xs">
            {CHALLENGE_STEPS.map((label, index) => {
              const number = index + 1;
              const done = number < flow.step || (number === 3 && flow.next === "move-on");
              const current = number === flow.step;
              return (
                <li
                  key={label}
                  aria-current={current ? "step" : undefined}
                  className={cn(
                    "flex min-h-8 items-center gap-1.5 rounded-md border px-2 py-1",
                    current ? "border-primary bg-primary/10 font-medium text-foreground" : "border-border text-muted-foreground",
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "flex size-5 shrink-0 items-center justify-center rounded-full text-[11px]",
                      done || current ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                    )}
                  >
                    {done ? <Check className="size-3" /> : number}
                  </span>
                  <span className="truncate">
                    <span className="sr-only">Step {number}: </span>
                    {label}
                  </span>
                </li>
              );
            })}
          </ol>
          <div className="space-y-0.5">
            <p className="text-sm font-medium">{flow.title}</p>
            <p className="text-xs text-muted-foreground">{flow.hint}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-2 p-4 sm:p-5">
          <p className="text-xs font-medium text-muted-foreground">{directionLabel(result.test_type, result.pair)}</p>
          {result.challenge_instruction && (
            <p dir="auto" className="text-sm">
              {result.challenge_instruction}
            </p>
          )}
          <p dir="auto" className="whitespace-pre-wrap break-words border-l-4 border-primary/40 pl-3 text-lg font-medium">
            {result.source_text}
          </p>
          <ListenButton className="h-11 sm:h-8" text={result.source_text} language={sourceLanguage} label="source text" />
          {result.vocabulary_highlights.length > 0 && (
            <details>
              <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium sm:min-h-8">Words to watch</summary>
              <ul className="flex flex-wrap gap-2 pt-1">
                {result.vocabulary_highlights.map((word, index) => (
                  <li key={`${index}-${word}`} dir="auto" className="rounded-md bg-muted px-2 py-1 text-sm">
                    {word}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </CardContent>
      </Card>

      {/* Visible overflow on phones, so the buttons can stick to the bottom of the screen. */}
      <Card className="max-md:overflow-visible">
        <CardContent className="space-y-3 p-4 sm:p-5">
          <VoiceTextarea
            aria-label="Your answer"
            className="min-h-28 resize-y bg-transparent"
            placeholder="Write your answer here…"
            dir="auto"
            maxLength={ATTEMPT_MAX}
            value={attempt}
            onChange={(event) => onProgress((current) => ({ ...current, attempt: event.target.value }))}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
                event.preventDefault();
                void check();
              }
            }}
          />
          <div className="flex flex-wrap gap-2 max-md:sticky max-md:bottom-0 max-md:z-10 max-md:bg-card max-md:py-2 max-md:pb-[max(0.5rem,env(safe-area-inset-bottom))]">
            {flow.next === "move-on" ? (
              <Button type="button" className="h-11 gap-1.5 max-md:flex-1 sm:h-9" onClick={onNext}>
                Next challenge
              </Button>
            ) : (
              <Button type="button" className="h-11 gap-1.5 max-md:flex-1 sm:h-9" disabled={!canCheck} onClick={() => void check()}>
                {checking && <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden />}
                {checking ? "Checking…" : feedback ? "Check again" : "Check my answer"}
              </Button>
            )}
            <Button type="button" variant="outline" className="h-11 gap-1.5 sm:h-9" aria-expanded={revealed} onClick={() => {
              onProgress((current) => ({ ...current, revealed: !current.revealed }));
              if (!revealed) showOnPhone(() => answerRef.current, "nearest");
            }}>
              {revealed ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
              <span className="md:hidden">{revealed ? "Hide answer" : "Model answer"}</span>
              <span className="max-md:hidden">{revealed ? "Hide model answer" : "Show model answer"}</span>
            </Button>
          </div>

          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>{error}</span>
            </div>
          )}

          <div ref={feedbackRef} role="status" className="max-md:scroll-mb-20">
            {feedback && (
              <div className={cn("space-y-2 rounded-lg border p-3 text-sm", VERDICTS[feedback.verdict].style, outdated && "opacity-60")}>
                <p className="font-medium">
                  {VERDICTS[feedback.verdict].label}
                  {outdated && " (for your earlier answer)"}
                </p>
                <MarkdownContent content={feedback.feedback} listen={false} size="compact" dir="auto" />
                {feedback.corrected_version && (
                  <p>
                    Corrected: <span dir="auto" className="font-medium">{feedback.corrected_version}</span>
                  </p>
                )}
                {feedback.improvement_tip && (
                  <p dir="auto" className="text-muted-foreground">
                    Tip: {feedback.improvement_tip}
                  </p>
                )}
              </div>
            )}
          </div>

          {revealed && (
            <div ref={answerRef} className="rounded-lg border border-border bg-muted/50 p-3 max-md:scroll-mb-20">
              <p className="text-xs font-medium text-muted-foreground">Model answer (other wordings can be right too)</p>
              <MarkdownContent content={result.correct_reference} listen={false} size="compact" dir="auto" className="mt-1" />
              {direction === "translate_to_target" && (
                <ListenButton className="h-11 sm:h-8" text={result.correct_reference} language={target} label="model answer" />
              )}
            </div>
          )}

          {(revealed || feedback) && result.cultural_tip && (
            <div className="border-t border-border pt-3">
              <p className="text-xs font-medium text-muted-foreground">Cultural tip</p>
              <MarkdownContent content={result.cultural_tip} listen={false} size="compact" dir="auto" />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
