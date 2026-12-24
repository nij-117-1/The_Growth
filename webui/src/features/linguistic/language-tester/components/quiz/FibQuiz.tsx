// src/features/linguistic/language-tester/components/quiz/FibQuiz.tsx
/**
 * Interactive fill-in-the-blank quiz rendered from a FibResponse. Each question lets the user
 * type an answer (Enter checks it) and checks it against the backend evaluation action, showing
 * correctness, feedback, and a grammar tip. The feedback takes focus so the result is announced.
 */
"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { AlertTriangle, Check, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { VoiceInput, ListenButton } from "@/features/voice";
import { cn } from "@/lib/utils";
import type { EvaluationResponse, FibQuestion, FibResponse } from "../../types";
import { fibEvaluateAction } from "../../actions/fib";

export function FibQuiz({ result }: { result: FibResponse }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<Record<string, EvaluationResponse>>({});
  const [pendingId, setPendingId] = useState<string | null>(null);
  // Errors are kept per sentence so the message shows beside the card that failed.
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleCheck = async (question: FibQuestion) => {
    const userAnswer = (answers[question.sentence] ?? "").trim();
    if (!userAnswer || pendingId) return;
    setPendingId(question.sentence);
    setErrors((current) => {
      const next = { ...current };
      delete next[question.sentence];
      return next;
    });
    try {
      const evaluation = await fibEvaluateAction({
        sentence_context: question.sentence,
        correct_word: question.correct_word,
        user_answer: userAnswer,
      });
      setFeedback((current) => ({ ...current, [question.sentence]: evaluation }));
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to check your answer. Your answer is still here, so try again.";
      setErrors((current) => ({ ...current, [question.sentence]: message }));
    } finally {
      setPendingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        AI-generated sentences. Each check sends the sentence and your answer to the AI model to be graded,
        so check unclear feedback with a teacher or dictionary.
      </p>

      {result.questions.map((question, index) => (
        <FibQuestionCard
          key={question.sentence}
          question={question}
          index={index}
          answer={answers[question.sentence] ?? ""}
          evaluation={feedback[question.sentence]}
          error={errors[question.sentence]}
          isChecking={pendingId === question.sentence}
          onAnswerChange={(value) =>
            setAnswers((current) => ({ ...current, [question.sentence]: value }))
          }
          onCheck={() => void handleCheck(question)}
        />
      ))}
    </div>
  );
}

interface FibQuestionCardProps {
  question: FibQuestion;
  index: number;
  answer: string;
  evaluation: EvaluationResponse | undefined;
  error: string | undefined;
  isChecking: boolean;
  onAnswerChange: (value: string) => void;
  onCheck: () => void;
}

function FibQuestionCard({
  question,
  index,
  answer,
  evaluation,
  error,
  isChecking,
  onAnswerChange,
  onCheck,
}: FibQuestionCardProps) {
  const feedbackRef = useRef<HTMLDivElement>(null);
  const isCorrect = evaluation?.is_correct === true;
  const isTypo = !isCorrect && evaluation?.status === "typo";

  // Move focus to the feedback. The Check button is disabled once the answer is right, which
  // would otherwise drop focus to the page top.
  useEffect(() => {
    if (evaluation) feedbackRef.current?.focus();
  }, [evaluation]);

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    if (answer.trim() && !isCorrect && !isChecking) onCheck();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base leading-relaxed">
          <span className="mr-2 text-muted-foreground">{index + 1}.</span>
          {question.sentence}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {question.hint && (
          <p className="text-xs text-muted-foreground">Hint: {question.hint}</p>
        )}
        {question.context_clue && (
          <p className="text-xs italic text-muted-foreground">{question.context_clue}</p>
        )}
        <div className="flex items-end gap-2">
          <VoiceInput
            wrapperClassName="flex-1 min-w-0"
            className="w-full bg-transparent h-11 md:h-8"
            aria-label={`Your answer for sentence ${index + 1}`}
            placeholder="Type your answer…"
            value={answer}
            onChange={(event) => onAnswerChange(event.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isChecking || isCorrect}
          />
          <Button
            variant="outline"
            onClick={onCheck}
            disabled={isChecking || isCorrect || !answer.trim()}
            className="h-11 gap-1.5 md:h-9"
          >
            {isChecking ? (
              <>
                <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />
                Checking…
              </>
            ) : isCorrect ? (
              "Checked"
            ) : evaluation ? (
              "Check again"
            ) : (
              "Check"
            )}
          </Button>
        </div>
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
        {evaluation && (
          <div
            ref={feedbackRef}
            tabIndex={-1}
            role="status"
            className={cn(
              "space-y-1 rounded-lg border p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isCorrect && "border-emerald-500/30 bg-emerald-500/5",
              isTypo && "border-border bg-muted/50",
              !isCorrect && !isTypo && "border-destructive/30 bg-destructive/5"
            )}
          >
            <p className="flex items-center gap-1.5 font-medium">
              {isCorrect && <Check className="h-4 w-4 text-emerald-500" aria-hidden="true" />}
              {!isCorrect && !isTypo && <X className="h-4 w-4 text-destructive" aria-hidden="true" />}
              {isTypo ? "Almost! Small typo." : isCorrect ? "Correct" : "Not quite."}
            </p>
            {evaluation.feedback && (
              <MarkdownContent content={evaluation.feedback} listen={false} size="compact" className="text-muted-foreground" />
            )}
            {evaluation.improvement_tip && (
              <p className="text-xs text-muted-foreground">Tip: {evaluation.improvement_tip}</p>
            )}
            <ListenButton
              label="feedback"
              text={[evaluation.feedback, evaluation.improvement_tip && `Tip: ${evaluation.improvement_tip}`]
                .filter(Boolean)
                .join(" ")}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
