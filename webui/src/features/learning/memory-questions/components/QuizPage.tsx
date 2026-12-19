// src/features/learning/memory-questions/components/QuizPage.tsx
/**
 * Memory quiz: one random question at a time, chosen from the ones due for
 * review. The learner recalls the answer, reveals it, then marks it known or
 * missed. Known questions wait longer before they return. Missed ones come back soon.
 */
"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { AlertTriangle, Brain, Check, Eye, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { recordQuizAnswerAction, pickQuizQuestionAction } from "../actions/crud";
import type { MemoryQuestion } from "../types";

interface Session {
  answered: number;
  correct: number;
}

export function QuizPage() {
  const [current, setCurrent] = useState<MemoryQuestion | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [session, setSession] = useState<Session>({ answered: 0, correct: 0 });
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Load the first question once on mount.
  useEffect(() => {
    startTransition(async () => {
      try {
        setCurrent(await pickQuizQuestionAction(null));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load a question.");
      } finally {
        setLoaded(true);
      }
    });
  }, []);

  function answer(correct: boolean) {
    if (!current) return;
    const asked = current;
    setError(null);
    startTransition(async () => {
      try {
        await recordQuizAnswerAction(asked.id, correct);
        setSession((prev) => ({ answered: prev.answered + 1, correct: prev.correct + (correct ? 1 : 0) }));
        setRevealed(false);
        setCurrent(await pickQuizQuestionAction(asked.id));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not save your answer. Please try again.");
      }
    });
  }

  function skip() {
    if (!current) return;
    const asked = current;
    setRevealed(false);
    startTransition(async () => {
      try {
        setCurrent(await pickQuizQuestionAction(asked.id));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load the next question.");
      }
    });
  }

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Memory Quiz</h1>
          <p className="text-sm text-muted-foreground">Recall the answer in your head first, then reveal it to check.</p>
        </div>
        <Button asChild variant="outline" className="h-11 sm:h-9">
          <Link href="/learning/memory-questions">Question Bank</Link>
        </Button>
      </header>

      <div className="space-y-2">
        <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
          This session: {session.answered} answered, {session.correct} recalled
          {session.answered > 0 && ` (${Math.round((session.correct / session.answered) * 100)}%)`}
        </p>
        <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
          <div
            className="h-full rounded-full bg-primary transition-all motion-reduce:transition-none"
            style={{ width: `${session.answered ? Math.round((session.correct / session.answered) * 100) : 0}%` }}
          />
        </div>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>{error}</span>
        </div>
      )}

      {!loaded || (isPending && !current) ? (
        <Card>
          <CardContent className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            Choosing a question…
          </CardContent>
        </Card>
      ) : !current ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <Brain className="h-8 w-8 text-muted-foreground/50" aria-hidden />
            <p className="text-sm font-medium">No questions to quiz yet</p>
            <p className="max-w-sm text-sm text-muted-foreground">Generate some questions in the Question Bank, then come back here.</p>
            <Button asChild className="h-11 sm:h-9">
              <Link href="/learning/memory-questions">Go to Question Bank</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card aria-busy={isPending}>
          <CardContent className="space-y-5 p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{current.label}</Badge>
              {current.questionType && <Badge variant="outline">{current.questionType}</Badge>}
            </div>
            <h2 className="break-words text-lg font-semibold leading-snug sm:text-xl">{current.question}</h2>

            {revealed ? (
              <div className="space-y-4">
                <div className="rounded-lg border bg-muted/40 p-4">
                  <p className="text-xs font-medium text-muted-foreground">Answer</p>
                  <p className="mt-1">{current.answer}</p>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="h-12 gap-2"
                    disabled={isPending}
                    onClick={() => answer(false)}
                  >
                    <X className="h-4 w-4" aria-hidden />
                    I missed it
                  </Button>
                  <Button type="button" className="h-12 gap-2" disabled={isPending} onClick={() => answer(true)}>
                    <Check className="h-4 w-4" aria-hidden />
                    I knew it
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <Button type="button" className="h-12 gap-2" disabled={isPending} onClick={() => setRevealed(true)}>
                  <Eye className="h-4 w-4" aria-hidden />
                  Show answer
                </Button>
                <Button type="button" variant="ghost" className="h-11 sm:h-9" disabled={isPending} onClick={skip}>
                  Skip for now
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
