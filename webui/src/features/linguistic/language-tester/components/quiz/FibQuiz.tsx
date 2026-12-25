/**
 * Fill-in-the-blank practice. Enter checks an answer: an exact match is marked right at once, any
 * other answer is graded by the AI. The learner can show a hint or the answer, hear the finished
 * sentence, and retry what was missed. Progress is saved with the result.
 */
"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { AlertTriangle, Check, ChevronLeft, ChevronRight, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { VoiceInput } from "@/features/voice";
import { cn } from "@/lib/utils";
import { fibEvaluateAction } from "../../actions/fib";
import { fillBlank, isExactAnswer } from "../../lib/text";
import { fibMistake } from "../../lib/mistakes";
import { remember } from "../../lib/remember";
import { useToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";
import { ANSWER_MAX, type FibAnswer, type FibQuestion, type FibResult } from "../../types";
import { ListenButton } from "@/features/voice/components/ListenButton";
import { PHONE_SCROLL_MARGIN, QuizNav, showOnPhone, type QuestionState } from "./QuizNav";

type Change = (current: FibAnswer) => FibAnswer;

interface FibQuizProps {
  result: FibResult;
  onAnswer: (index: number, change: Change) => void;
  onRestart: (progress: Record<string, FibAnswer>) => void;
}

const isDone = (entry: FibAnswer | undefined) => Boolean(entry?.revealed || entry?.evaluation?.is_correct);

export function FibQuiz({ result, onAnswer, onRestart }: FibQuizProps) {
  const progress = result.progress ?? {};
  const total = result.questions.length;
  const entries = result.questions.map((_, index) => progress[index]);
  const correct = entries.filter((entry) => entry?.evaluation?.is_correct && !entry.revealed).length;
  const done = entries.filter(isDone).length;
  // Remounts the cards on restart, so pending and error state is dropped too.
  const [round, setRound] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  // Phones show one sentence at a time; a finished set can also be listed for review.
  const [current, setCurrent] = useState(() => Math.max(0, entries.findIndex((entry) => !isDone(entry))));
  const [reviewing, setReviewing] = useState(false);
  const showAll = reviewing && done === total;

  const goTo = (index: number) => {
    setCurrent(index);
    showOnPhone(() => (showAll ? rootRef.current?.querySelector(`[data-question="${index}"]`) : rootRef.current));
  };

  const states: QuestionState[] = entries.map((entry) => {
    if (entry?.revealed) return "wrong";
    if (entry?.evaluation?.is_correct) return "correct";
    if (entry?.evaluation) return "wrong";
    return entry?.answer.trim() ? "answered" : "open";
  });

  const restart = (keepCorrect: boolean) => {
    const kept = entries.flatMap((entry, index) =>
      keepCorrect && entry?.evaluation?.is_correct && !entry.revealed ? [[String(index), entry] as const] : [],
    );
    onRestart(Object.fromEntries(kept));
    const keptIndexes = new Set(kept.map(([index]) => index));
    setCurrent(Math.max(0, entries.findIndex((_, index) => !keptIndexes.has(String(index)))));
    setReviewing(false);
    showOnPhone(() => rootRef.current);
    setRound((current) => current + 1);
  };

  return (
    <div ref={rootRef} className={cn("space-y-4", PHONE_SCROLL_MARGIN)}>
      <QuizNav states={states} current={showAll ? null : current} onSelect={goTo} />

      <div className={cn("space-y-4", !showAll && "max-md:min-h-[45dvh]")}>
        {result.questions.map((question, index) => (
          <div
            key={`${round}-${index}`}
            data-question={index}
            className={cn(PHONE_SCROLL_MARGIN, !showAll && index !== current && "max-md:hidden")}
          >
            <FibCard
              question={question}
              index={index}
              entry={progress[index]}
              language={result.pair?.target}
              onChange={(change) => onAnswer(index, change)}
            />
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-3 max-md:sticky max-md:bottom-0 max-md:z-10 max-md:bg-background/95 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))] max-md:backdrop-blur max-md:-mx-4 max-md:gap-2 max-md:px-4 sm:max-md:-mx-6 sm:max-md:px-6 max-md:[@media(max-height:480px)]:static">
        <p role="status" className="text-sm font-medium">
          {correct} of {total} correct{done < total ? `, ${total - done} to go` : ""}
        </p>
        {done > 0 && (
          <div className="flex flex-wrap gap-2 max-md:*:flex-1">
            {done === total && correct < total && (
              <Button type="button" className="h-11 sm:h-9" onClick={() => restart(true)}>
                Retry missed ({total - correct})
              </Button>
            )}
            <Button type="button" variant="outline" className="h-11 sm:h-9" onClick={() => restart(false)}>
              Start over
            </Button>
          </div>
        )}
        {!showAll && (
          <div className="flex w-full gap-2 md:hidden">
            <Button
              type="button"
              variant="outline"
              className="size-11 shrink-0"
              onClick={() => goTo(current - 1)}
              disabled={current === 0}
              aria-label="Previous sentence"
            >
              <ChevronLeft aria-hidden />
            </Button>
            {done === total ? (
              <Button
                type="button"
                variant="secondary"
                className="h-11 flex-1"
                onClick={() => {
                  setReviewing(true);
                  showOnPhone(() => rootRef.current);
                }}
              >
                Review all
              </Button>
            ) : (
              <Button
                type="button"
                variant={isDone(entries[current]) ? "default" : "outline"}
                className="h-11 flex-1 gap-1.5"
                onClick={() => goTo((current + 1) % total)}
              >
                {current < total - 1 ? "Next sentence" : "Back to the first"}
                <ChevronRight aria-hidden />
              </Button>
            )}
            {done === total && (
              <Button
                type="button"
                variant="outline"
                className="size-11 shrink-0"
                onClick={() => goTo(current + 1)}
                disabled={current === total - 1}
                aria-label="Next sentence"
              >
                <ChevronRight aria-hidden />
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

interface FibCardProps {
  question: FibQuestion;
  index: number;
  entry: FibAnswer | undefined;
  language: string | undefined;
  onChange: (change: Change) => void;
}

function FibCard({ question, index, entry, language, onChange }: FibCardProps) {
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const { targetLanguage } = useToolLanguagePair();
  const answer = entry?.answer ?? "";
  const evaluation = entry?.evaluation;
  const revealed = entry?.revealed === true;
  const isCorrect = evaluation?.is_correct === true;
  const isTypo = !isCorrect && evaluation?.status === "typo";
  const done = isDone(entry);

  const check = async () => {
    const userAnswer = answer.trim();
    if (!userAnswer || checking || done) return;
    setError(null);
    if (isExactAnswer(userAnswer, question.correct_word)) {
      onChange((current) => ({
        ...current,
        evaluation: { is_correct: true, status: "correct", feedback: "", improvement_tip: null },
      }));
      return;
    }
    setChecking(true);
    try {
      const response = await fibEvaluateAction({
        sentence_context: question.sentence,
        correct_word: question.correct_word,
        user_answer: userAnswer,
      });
      if (!response.ok) {
        setError(response.error);
        return;
      }
      // Checking the same answer again must not count it twice.
      if (!response.data.is_correct && !evaluation && (!language || language === targetLanguage)) {
        void remember([fibMistake(question, userAnswer)]);
      }
      // Ignore the grade if the answer was edited or given up while it was being checked.
      onChange((current) =>
        current.answer.trim() === userAnswer && !current.revealed ? { ...current, evaluation: response.data } : current,
      );
    } catch {
      setError("Could not check your answer. It is still here, so try again.");
    } finally {
      setChecking(false);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    void check();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base leading-relaxed">
          <span className="mr-2 text-muted-foreground">{index + 1}.</span>
          <span dir="auto">{done ? fillBlank(question.sentence, question.correct_word) : question.sentence}</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {question.context_clue && (
          <p dir="auto" className="text-sm text-muted-foreground">
            {question.context_clue}
          </p>
        )}
        {showHint && !done && (
          <p dir="auto" className="text-sm text-muted-foreground">
            Hint: {question.hint}
          </p>
        )}
        <div className="flex items-center gap-2">
          <VoiceInput
            wrapperClassName="flex-1 min-w-0"
            className="h-11 w-full bg-transparent max-md:scroll-mb-40 md:h-9"
            aria-label={`Missing word in sentence ${index + 1}`}
            placeholder="Missing word…"
            dir="auto"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
            maxLength={ANSWER_MAX}
            value={answer}
            // A new answer makes the old grade out of date.
            onChange={(event) => onChange(() => ({ answer: event.target.value }))}
            onKeyDown={handleKeyDown}
            readOnly={checking || done}
          />
          <Button type="button" variant="outline" onClick={() => void check()} disabled={checking || done || !answer.trim()} className="h-11 gap-1.5 md:h-9">
            {checking && <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden />}
            {checking ? "Checking…" : "Check"}
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {!done && question.hint && !showHint && (
            <Button type="button" variant="ghost" size="sm" className="h-11 sm:h-8" onClick={() => setShowHint(true)}>
              Show hint
            </Button>
          )}
          {!done && (
            <Button type="button" variant="ghost" size="sm" className="h-11 sm:h-8" disabled={checking} onClick={() => onChange((current) => ({ ...current, revealed: true }))}>
              Show answer
            </Button>
          )}
          {done && <ListenButton className="h-11 sm:h-8" text={fillBlank(question.sentence, question.correct_word)} language={language} label={`sentence ${index + 1}`} />}
        </div>

        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>{error}</span>
          </div>
        )}
        <div role="status">
          {revealed ? (
            <p className="rounded-lg border border-border bg-muted/50 p-3 text-sm">
              Answer: <strong dir="auto">{question.correct_word}</strong>
            </p>
          ) : (
            evaluation && (
              <div
                className={cn(
                  "space-y-1 rounded-lg border p-3 text-sm",
                  isCorrect && "border-success/30 bg-success/5",
                  isTypo && "border-border bg-muted/50",
                  !isCorrect && !isTypo && "border-destructive/30 bg-destructive/5",
                )}
              >
                <p className="flex items-center gap-1.5 font-medium">
                  {isCorrect && <Check className="size-4 text-success" aria-hidden />}
                  {!isCorrect && !isTypo && <X className="size-4 text-destructive" aria-hidden />}
                  {isCorrect ? "Correct" : isTypo ? "Almost. Fix it and check again." : "Not quite. Try again."}
                </p>
                {evaluation.feedback && (
                  <MarkdownContent content={evaluation.feedback} listen={false} size="compact" dir="auto" className="text-muted-foreground" />
                )}
                {evaluation.improvement_tip && (
                  <p dir="auto" className="text-muted-foreground">
                    Tip: {evaluation.improvement_tip}
                  </p>
                )}
              </div>
            )
          )}
        </div>
      </CardContent>
    </Card>
  );
}
