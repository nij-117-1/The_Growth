// src/features/learning/memory-questions/components/QuestionDetail.tsx
/**
 * One saved question on its own page. The answer stays hidden until the learner
 * asks for it, so they can try the recall first. The wording can be edited here;
 * the review history and next review date are kept.
 */
"use client";

import { unwrap } from "@/features/learning/memory-helper/lib/action-result";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { AlertTriangle, ArrowLeft, Eye, EyeOff, Pencil, Play, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Textarea } from "@/components/ui/textarea";
import { deleteMemoryQuestionAction, editMemoryQuestionAction } from "../actions/crud";
import { recallLabel } from "../lib/topics";
import type { MemoryQuestion } from "../types";

const QUESTION_MAX = 1000;
const ANSWER_MAX = 2000;

function dueLabel(dueAt: string, asOf: number): string {
  if (Date.parse(dueAt) <= asOf) return "Due now";
  return `Next review ${new Date(dueAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}`;
}

export function QuestionDetail({ question: initial, asOf }: { question: MemoryQuestion; asOf: number }) {
  const router = useRouter();
  // Local copy so an edit shows at once. The page refreshes after a save, so it stays in step with the server.
  const [question, setQuestion] = useState(initial);
  const [revealed, setRevealed] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [draftQuestion, setDraftQuestion] = useState("");
  const [draftAnswer, setDraftAnswer] = useState("");
  const [editError, setEditError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const editQuestionRef = useRef<HTMLTextAreaElement>(null);

  // Move focus into the editor so keyboard and screen reader users land on the first field.
  useEffect(() => {
    if (editing) editQuestionRef.current?.focus();
  }, [editing]);

  function startEdit() {
    setDraftQuestion(question.question);
    setDraftAnswer(question.answer);
    setEditError(null);
    setConfirmingDelete(false);
    setEditing(true);
  }

  function saveEdit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;
    setEditError(null);
    startTransition(async () => {
      try {
        const updated = unwrap(await editMemoryQuestionAction({
          id: question.id,
          question: draftQuestion,
          answer: draftAnswer,
        }));
        setQuestion(updated);
        setEditing(false);
        router.refresh();
      } catch (err) {
        setEditError(err instanceof Error ? err.message : "Could not save your changes. Please try again.");
      }
    });
  }

  function askDelete() {
    setError(null);
    setConfirmingDelete(true);
  }

  function remove() {
    setError(null);
    setConfirmingDelete(false);
    startTransition(async () => {
      try {
        const ok = unwrap(await deleteMemoryQuestionAction(question.id));
        if (ok) {
          router.push("/remember/memory-questions");
          router.refresh();
        } else {
          setError("This question was already removed.");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not delete this question.");
      }
    });
  }

  const canSave = draftQuestion.trim().length >= 3 && draftAnswer.trim().length > 0 && !isPending;
  const deletePreview = question.question.length > 60 ? `${question.question.slice(0, 60).trimEnd()}…` : question.question;

  return (
    <div className="mx-auto w-full max-w-2xl space-y-5">
      <Link
        href="/remember/memory-questions"
        className="inline-flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground md:min-h-0"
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

          {editing ? (
            <form onSubmit={saveEdit} className="space-y-4" aria-label="Edit question">
              <div className="space-y-1.5">
                <label htmlFor="edit-question" className="text-sm font-medium">
                  Question
                </label>
                <Textarea
                  id="edit-question"
                  ref={editQuestionRef}
                  value={draftQuestion}
                  maxLength={QUESTION_MAX}
                  disabled={isPending}
                  onChange={(event) => setDraftQuestion(event.target.value)}
                  aria-describedby="edit-rules"
                  aria-invalid={draftQuestion.trim().length > 0 && draftQuestion.trim().length < 3}
                  className="min-h-20"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="edit-answer" className="text-sm font-medium">
                  Answer
                </label>
                <Textarea
                  id="edit-answer"
                  value={draftAnswer}
                  maxLength={ANSWER_MAX}
                  disabled={isPending}
                  onChange={(event) => setDraftAnswer(event.target.value)}
                  aria-describedby="edit-rules"
                  className="min-h-24"
                />
              </div>
              <p id="edit-rules" className="text-xs text-muted-foreground">
                The question needs at least 3 characters and the answer cannot be empty. Changing the wording keeps this
                question&apos;s review history and its next review date.
              </p>
              {editError && (
                <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  <span>{editError}</span>
                </div>
              )}
              <div className="flex flex-col gap-2 max-md:flex-col-reverse sm:flex-row sm:justify-end">
                <Button type="button" variant="ghost" className="h-11 sm:h-11 md:h-9" disabled={isPending} onClick={() => setEditing(false)}>
                  Cancel
                </Button>
                <Button type="submit" className="h-11 sm:h-11 md:h-9" disabled={!canSave}>
                  {isPending ? "Saving…" : "Save changes"}
                </Button>
              </div>
            </form>
          ) : (
            <>
              <h1 className="text-lg font-semibold leading-snug break-words sm:text-xl">{question.question}</h1>

              {revealed ? (
                <div className="space-y-3">
                  <div className="rounded-lg border bg-muted/40 p-4">
                    <p className="text-xs font-medium text-muted-foreground">Answer</p>
                    <div className="mt-1 min-w-0 break-words">
                      <MarkdownContent content={question.answer} listen={false} />
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                    <Button type="button" variant="outline" className="h-11 gap-2 sm:h-11 md:h-9" onClick={() => setRevealed(false)}>
                      <EyeOff className="h-4 w-4" aria-hidden />
                      Hide answer
                    </Button>
                    <Button asChild variant="outline" className="h-11 gap-2 sm:h-11 md:h-9">
                      <Link href={`/remember/memory-quiz?topic=${encodeURIComponent(question.label)}`}>
                        <Play className="h-4 w-4" aria-hidden />
                        Quiz this topic
                      </Link>
                    </Button>
                  </div>
                </div>
              ) : (
                <Button type="button" className="h-12 w-full gap-2 sm:w-auto" onClick={() => setRevealed(true)}>
                  <Eye className="h-4 w-4" aria-hidden />
                  Show answer
                </Button>
              )}

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-muted-foreground" role="status">
                  {recallLabel(question)}
                </p>
                <Button type="button" variant="outline" className="h-11 gap-2 sm:h-11 md:h-9" disabled={isPending} onClick={startEdit}>
                  <Pencil className="h-4 w-4" aria-hidden />
                  Edit question
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>{error}</span>
        </div>
      )}

      {!editing &&
        (confirmingDelete ? (
          <div role="group" aria-label="Confirm delete" className="flex flex-col gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm">
              Delete &ldquo;{deletePreview}&rdquo;? This cannot be undone.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button type="button" variant="outline" className="h-11 sm:h-11 md:h-9" disabled={isPending} onClick={() => setConfirmingDelete(false)}>
                Keep question
              </Button>
              <Button type="button" variant="destructive" className="h-11 gap-2 sm:h-11 md:h-9" disabled={isPending} onClick={remove}>
                <Trash2 className="h-4 w-4" aria-hidden />
                Delete question
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex justify-end">
            <Button type="button" variant="ghost" className="h-11 gap-2 sm:h-11 md:h-9" disabled={isPending} onClick={askDelete}>
              <Trash2 className="h-4 w-4" aria-hidden />
              Delete question
            </Button>
          </div>
        ))}
    </div>
  );
}
