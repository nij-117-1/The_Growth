// src/features/learning/memory-questions/components/QuestionBankPage.tsx
/**
 * Question Bank: generate recall questions from content, browse them grouped by
 * label, search them, and delete the ones you no longer need.
 */
"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { AlertTriangle, Brain, Loader2, Play, Search, Trash2, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  deleteMemoryQuestionAction,
  generateMemoryQuestionsAction,
} from "../actions/crud";
import type { MemoryQuestion } from "../types";

const COUNT_OPTIONS = [3, 5, 8, 10] as const;
const CONTENT_MAX = 4000;
const LABEL_MAX = 80;

function formatDue(dueAt: string, asOf: number): string {
  if (Date.parse(dueAt) <= asOf) return "Due now";
  return `Next review ${new Date(dueAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}`;
}

/**
 * `asOf` is the server's time when the page was rendered (ms since epoch). Passing it in keeps
 * server and client markup identical, so "Due now" never causes a hydration mismatch.
 */
export function QuestionBankPage({ initialQuestions, asOf }: { initialQuestions: MemoryQuestion[]; asOf: number }) {
  const [items, setItems] = useState<MemoryQuestion[]>(initialQuestions);
  const [content, setContent] = useState("");
  const [label, setLabel] = useState("");
  const [count, setCount] = useState<(typeof COUNT_OPTIONS)[number]>(5);
  const [filter, setFilter] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const dueCount = useMemo(() => items.filter((item) => Date.parse(item.dueAt) <= asOf).length, [items, asOf]);

  const groups = useMemo(() => {
    const query = filter.trim().toLowerCase();
    const visible = query
      ? items.filter((item) => `${item.label} ${item.question} ${item.answer}`.toLowerCase().includes(query))
      : items;
    const map = new Map<string, MemoryQuestion[]>();
    for (const item of visible) {
      const list = map.get(item.label) ?? [];
      list.push(item);
      map.set(item.label, list);
    }
    return [...map.entries()];
  }, [items, filter]);

  function generate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        const created = await generateMemoryQuestionsAction({ content, label, count });
        setItems((prev) => [...created, ...prev]);
        setContent("");
        setLabel("");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not create questions. Please try again.");
      }
    });
  }

  function remove(id: string) {
    if (confirmingId !== id) {
      setConfirmingId(id);
      return;
    }
    setConfirmingId(null);
    startTransition(async () => {
      try {
        const ok = await deleteMemoryQuestionAction(id);
        if (ok) setItems((prev) => prev.filter((item) => item.id !== id));
        else setError("That question was already removed.");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not delete the question.");
      }
    });
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Question Bank</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Turn what you learn into short recall questions, then review them in the quiz so the memory stays fresh.
          </p>
        </div>
        <Button asChild className="h-11 gap-2 sm:h-9">
          <Link href="/learning/memory-quiz">
            <Play className="h-4 w-4" aria-hidden />
            Start quiz
          </Link>
        </Button>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Questions" value={items.length} />
        <Stat label="Due now" value={dueCount} />
        <Stat label="Topics" value={new Set(items.map((item) => item.label)).size} />
      </div>

      <Card>
        <CardContent className="p-4 sm:p-5">
          <form onSubmit={generate} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="mq-content" className="text-sm font-medium">
                Content to turn into questions
              </label>
              <Textarea
                id="mq-content"
                value={content}
                onChange={(event) => setContent(event.target.value)}
                maxLength={CONTENT_MAX}
                disabled={isPending}
                placeholder="Paste the facts, definitions, or notes you want to remember…"
                className="min-h-24"
              />
              <p className="text-xs text-muted-foreground">
                At least 5 characters. {content.trim().length}/{CONTENT_MAX}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
              <div className="space-y-1.5">
                <label htmlFor="mq-label" className="text-sm font-medium">
                  Group name <span className="font-normal text-muted-foreground">(optional)</span>
                </label>
                <Input
                  id="mq-label"
                  value={label}
                  maxLength={LABEL_MAX}
                  onChange={(event) => setLabel(event.target.value)}
                  disabled={isPending}
                  placeholder="e.g. Photosynthesis"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="mq-count" className="text-sm font-medium">
                  Questions
                </label>
                <select
                  id="mq-count"
                  value={count}
                  disabled={isPending}
                  onChange={(event) => setCount(Number(event.target.value) as (typeof COUNT_OPTIONS)[number])}
                  className="h-9 w-full rounded-md border bg-transparent px-2 text-sm sm:w-24"
                >
                  {COUNT_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {error && (
              <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <Button type="submit" size="lg" disabled={isPending || content.trim().length < 5} className="h-11 w-full gap-2 sm:w-auto">
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
              {isPending ? "Writing questions…" : "Generate questions"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          aria-label="Search questions"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          placeholder="Search questions and answers"
          className="pl-9"
        />
      </div>

      {items.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
            <Brain className="h-8 w-8 text-muted-foreground/50" aria-hidden />
            <p className="text-sm font-medium">No questions yet</p>
            <p className="max-w-sm text-sm text-muted-foreground">Paste some content above and generate questions to build your bank.</p>
          </CardContent>
        </Card>
      ) : groups.length === 0 ? (
        <p className="text-sm text-muted-foreground">No questions match “{filter}”.</p>
      ) : (
        groups.map(([groupLabel, questions]) => (
          <section key={groupLabel} className="space-y-3" aria-label={groupLabel}>
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              {groupLabel}
              <Badge variant="secondary">{questions.length}</Badge>
            </h2>
            <ul className="space-y-3">
              {questions.map((item) => (
                <li key={item.id}>
                  <Card>
                    <CardContent className="space-y-2 p-4">
                      <p className="font-medium">{item.question}</p>
                      <details className="group text-sm text-muted-foreground">
                        <summary className="cursor-pointer select-none text-primary underline-offset-2 hover:underline">
                          Show answer
                        </summary>
                        <p className="mt-2 text-foreground">{item.answer}</p>
                      </details>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-muted-foreground">
                        <span>
                          {item.timesAsked > 0 ? `Recalled ${item.timesCorrect} of ${item.timesAsked}` : "Not quizzed yet"} ·{" "}
                          {formatDue(item.dueAt, asOf)}
                        </span>
                        <Button
                          type="button"
                          variant={confirmingId === item.id ? "destructive" : "ghost"}
                          size="sm"
                          className={cn("h-9 gap-1.5", confirmingId !== item.id && "text-muted-foreground")}
                          disabled={isPending}
                          onClick={() => remove(item.id)}
                          aria-label={confirmingId === item.id ? "Confirm deleting this question" : "Delete this question"}
                        >
                          <Trash2 className="h-4 w-4" />
                          {confirmingId === item.id ? "Tap again to delete" : "Delete"}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <CardContent className="flex items-center justify-between p-4">
        <span className="text-sm text-muted-foreground">{label}</span>
        <span className="text-2xl font-semibold tabular-nums">{value}</span>
      </CardContent>
    </Card>
  );
}
