// src/features/learning/memory-questions/components/QuestionDetail.tsx
/**
 * One saved question on its own page. The answer stays hidden until the learner
 * asks for it, so they can try the recall first.
 */
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AlertTriangle, ArrowLeft, Eye, EyeOff, RotateCcw, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { deleteMemoryQuestionAction } from "../actions/crud";
import type { MemoryQuestion } from "../types";

function dueLabel(dueAt: string, asOf: number): string {
  if (Date.parse(dueAt) <= asOf) return "Due now";
  return `Next review ${new Date(dueAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}`;
}

export function QuestionDetail({ question, asOf }: { question: MemoryQuestion; asOf: number }) {
  const router = useRouter();
  const [revealed, setRevealed] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function remove() {
    if (!confirmingDelete) {
      setConfirmingDelete(true);
      return;
    }
    setError(null);
    startTransition(async () => {
      try {
        const ok = await deleteMemoryQuestionAction(question.id);
        if (ok) {
          router.push("/learning/memory-questions");
          router.refresh();
        } else {
          setError("This question was already removed.");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not delete this question.");
      }
    });
  }

  const reviewed = question.timesAsked > 0;

  return (
    <div className="mx-auto w-full max-w-2xl space-y-5">
      <Link
        href="/learning/memory-questions"
        className="inline-flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground sm:min-h-0"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        All questions
      </Link>

      <Card>
        <CardContent className="space-y-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Badge variant="secondary">{question.label}</Badge>
            {question.questionType && <Badge variant="outline">{question.questionType}</Badge>}
            <span>{dueLabel(question.dueAt, asOf)}</span>
          </div>

          <h1 className="text-lg font-semibold leading-snug break-words sm:text-xl">{question.question}</h1>

          {revealed ? (
            <div className="space-y-3">
              <div className="rounded-lg border bg-muted/40 p-4">
                <p className="text-xs font-medium text-muted-foreground">Answer</p>
                <p className="mt-1 break-words">{question.answer}</p>
              </div>
              <Button type="button" variant="outline" className="h-11 gap-2 sm:h-9" onClick={() => setRevealed(false)}>
                <EyeOff className="h-4 w-4" aria-hidden />
                Hide answer
              </Button>
            </div>
          ) : (
            <Button type="button" className="h-12 w-full gap-2 sm:w-auto" onClick={() => setRevealed(true)}>
              <Eye className="h-4 w-4" aria-hidden />
              Show answer
            </Button>
          )}

          <p className="text-sm text-muted-foreground" role="status">
            {reviewed ? `Recalled ${question.timesCorrect} of ${question.timesAsked} times` : "Not quizzed yet"}
          </p>
        </CardContent>
      </Card>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>{error}</span>
        </div>
      )}

      <div className="flex justify-end">
        <Button
          type="button"
          variant={confirmingDelete ? "destructive" : "ghost"}
          className="h-11 gap-2 sm:h-9"
          disabled={isPending}
          onClick={remove}
        >
          {confirmingDelete ? <RotateCcw className="h-4 w-4" aria-hidden /> : <Trash2 className="h-4 w-4" aria-hidden />}
          {confirmingDelete ? "Tap again to delete this question" : "Delete question"}
        </Button>
      </div>
    </div>
  );
}
