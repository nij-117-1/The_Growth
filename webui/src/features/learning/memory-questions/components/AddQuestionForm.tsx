/**
 * Writes one question by hand, without the model. Closed by default. The topic stays filled
 * after a save, so several questions on one topic are quick to add.
 */
"use client";

import { unwrap } from "@/features/learning/memory-helper/lib/action-result";
import { useState, useTransition } from "react";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { addMemoryQuestionAction } from "../actions/crud";
import type { MemoryQuestion } from "../types";

interface AddQuestionFormProps {
  topics: string[];
  onAdded: (question: MemoryQuestion, asOf: number) => void;
}

export function AddQuestionForm({ topics, onAdded }: AddQuestionFormProps) {
  const [label, setLabel] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const canSave = question.trim().length >= 3 && answer.trim().length > 0 && !isPending;

  function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSave) return;
    setError(null);
    startTransition(async () => {
      try {
        const added = unwrap(await addMemoryQuestionAction({ label, question, answer }));
        onAdded(added.question, added.asOf);
        setQuestion("");
        setAnswer("");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not add the question. Please try again.");
      }
    });
  }

  return (
    <details className="rounded-xl border border-border bg-card">
      <summary className="min-h-11 cursor-pointer px-4 py-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        Write your own question
      </summary>
      <form onSubmit={save} className="space-y-4 border-t border-border p-4 sm:p-5">
        <div className="space-y-1.5">
          <label htmlFor="mq-own-question" className="text-sm font-medium">
            Question
          </label>
          <Textarea id="mq-own-question" value={question} maxLength={1000} disabled={isPending} onChange={(event) => setQuestion(event.target.value)} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="mq-own-answer" className="text-sm font-medium">
            Answer
          </label>
          <Textarea id="mq-own-answer" value={answer} maxLength={2000} disabled={isPending} onChange={(event) => setAnswer(event.target.value)} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="mq-own-topic" className="text-sm font-medium">
            Topic <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <Input id="mq-own-topic" list="mq-own-topics" value={label} maxLength={80} disabled={isPending} onChange={(event) => setLabel(event.target.value)} />
          <datalist id="mq-own-topics">
            {topics.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" variant="outline" disabled={!canSave} className="h-11 w-full gap-2 sm:h-11 md:h-9 sm:w-auto">
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />}
          {isPending ? "Adding…" : "Add question"}
        </Button>
      </form>
    </details>
  );
}
