// src/features/learning/memory-questions/components/QuestionBankPage.tsx
/**
 * Question Bank: a compact, paginated list of saved questions. Each question
 * opens on its own page to reveal the answer. New questions are generated in a
 * panel that stays closed once the bank has questions.
 */
"use client";

import { unwrap } from "@/features/learning/memory-helper/lib/action-result";
import Link from "next/link";
import { useMemo, useRef, useState, useTransition } from "react";
import { AlertTriangle, Brain, Check, ChevronDown, ChevronLeft, ChevronRight, Loader2, Play, Search, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/features/common/components/states";
import { cn } from "@/lib/utils";
import { generateMemoryQuestionsAction } from "../actions/crud";
import { AddQuestionForm } from "./AddQuestionForm";
import { TopicShelves } from "./TopicShelves";
import {
  AUTO_COUNT,
  COUNT_OPTIONS,
  CUSTOM_TYPE_MAX,
  DEFAULT_COUNT,
  DEFAULT_QUESTION_TYPE,
  OTHER_QUESTION_TYPE,
  QUESTION_TYPE_OPTIONS,
  resolveCount,
  resolveQuestionType,
  type CountChoice,
} from "../lib/options";
import { recallLabel } from "../lib/topics";
import type { MemoryQuestion } from "../types";

const PAGE_SIZE = 10;
const CONTENT_MAX = 4000;
const LABEL_MAX = 80;
const ALL_TOPICS = "__all__";

/** Fills the form only. Nothing is sent to the model until the learner presses Generate. */
const EXAMPLE = {
  label: "Water cycle",
  content:
    "The water cycle: water evaporates from oceans and lakes, rises and cools into clouds (condensation), then falls as rain or snow (precipitation). It runs back to the sea over land or soaks into the ground.",
};

function formatDue(dueAt: string, asOf: number): string {
  if (Date.parse(dueAt) <= asOf) return "Due now";
  return `Next review ${new Date(dueAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}`;
}

// Adopted design (design-lab, 2026-12-30). Differs on purpose: topic cards above the list (filter and quiz per topic),
// a worked example in the empty state, and a recall line on each question. Once there are questions, the list comes first on phones.
/**
 * `asOf` is the server's time when the page was rendered (ms since epoch). Passing it in keeps
 * server and client markup identical, so "Due now" never causes a hydration mismatch.
 */
export function QuestionBankPage({
  initialQuestions,
  asOf: initialAsOf,
  initialTopic = "",
}: {
  initialQuestions: MemoryQuestion[];
  asOf: number;
  /** Fills the generate form when the page is opened from a link. */
  initialTopic?: string;
}) {
  const [items, setItems] = useState<MemoryQuestion[]>(initialQuestions);
  // Moves forward when questions are added, so new ones are judged on the server's clock.
  const [asOf, setAsOf] = useState(initialAsOf);
  const [notice, setNotice] = useState<string | null>(null);
  const [content, setContent] = useState(initialTopic);
  const [label, setLabel] = useState(initialTopic.slice(0, LABEL_MAX));
  const [count, setCount] = useState<CountChoice>(DEFAULT_COUNT);
  const [typeChoice, setTypeChoice] = useState(DEFAULT_QUESTION_TYPE);
  const [customType, setCustomType] = useState("");
  const [filter, setFilter] = useState("");
  const [topic, setTopic] = useState(ALL_TOPICS);
  const [page, setPage] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const contentRef = useRef<HTMLTextAreaElement>(null);

  function useExample() {
    setContent(EXAMPLE.content);
    setLabel(EXAMPLE.label);
    setError(null);
    contentRef.current?.focus();
  }

  const dueCount = useMemo(() => items.filter((item) => Date.parse(item.dueAt) <= asOf).length, [items, asOf]);
  const topics = useMemo(() => [...new Set(items.map((item) => item.label))].sort((a, b) => a.localeCompare(b)), [items]);

  const filtered = useMemo(() => {
    const query = filter.trim().toLowerCase();
    return items.filter(
      (item) =>
        (topic === ALL_TOPICS || item.label === topic) &&
        (!query || `${item.label} ${item.question} ${item.answer}`.toLowerCase().includes(query)),
    );
  }, [items, filter, topic]);

  // Clamp here instead of resetting in an effect: the page can only go past the end
  // when the filter shrinks the list, and the handlers below reset it to the first page.
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const pageItems = filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);
  const firstShown = filtered.length === 0 ? 0 : currentPage * PAGE_SIZE + 1;
  const lastShown = Math.min(filtered.length, (currentPage + 1) * PAGE_SIZE);

  const resolvedType = resolveQuestionType(typeChoice, customType);
  const typeHint = QUESTION_TYPE_OPTIONS.find((option) => option.value === typeChoice)?.hint;
  const canGenerate = content.trim().length >= 5 && resolvedType.length > 0 && !isPending;

  function generate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canGenerate) return;
    setError(null);
    setNotice(null);
    const input = { content, label, count: resolveCount(count), questionType: resolvedType };
    startTransition(async () => {
      try {
        const { questions: created, asOf: createdAsOf } = unwrap(await generateMemoryQuestionsAction(input));
        setItems((prev) => [...created, ...prev]);
        setAsOf(createdAsOf);
        setNotice(`Added ${created.length} AI-generated ${created.length === 1 ? "question" : "questions"} to your bank.`);
        setContent("");
        setLabel("");
        setPage(0);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not create questions. Please try again.");
      }
    });
  }

  return (
    <div
      className={cn(
        "mx-auto w-full max-w-5xl space-y-6 max-md:flex max-md:flex-col max-md:gap-4 max-md:space-y-0",
        // Phones: once there are questions, the list comes before the two ways of adding more.
        items.length > 0 && !initialTopic && "max-md:[&>details]:order-2 max-md:[&>[data-notice]]:order-3 max-md:[&>[data-quiz-bar]]:order-4",
      )}
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Question Bank</h1>
          <p className={cn("max-w-2xl text-sm text-muted-foreground", items.length > 0 && "max-md:hidden")}>
            Short recall questions from what you learn. Review them in the quiz to keep the memory fresh.
          </p>
        </div>
        {items.length > 0 && (
          <Button asChild className="h-11 gap-2 max-md:hidden sm:h-11 md:h-9">
            <Link href="/remember/memory-quiz">
              <Play className="h-4 w-4" aria-hidden />
              {dueCount > 0 ? `Start quiz (${dueCount} due)` : "Start quiz"}
            </Link>
          </Button>
        )}
      </header>

      {items.length > 0 && (
        <p className="text-sm text-muted-foreground">
          {items.length} {items.length === 1 ? "question" : "questions"} · {dueCount} due now · {topics.length}{" "}
          {topics.length === 1 ? "topic" : "topics"}
        </p>
      )}

      {/* Closed once the bank has questions, so the list is the first thing on the page. */}
      <details className="group rounded-xl border border-border bg-card" open={items.length === 0 || initialTopic ? true : undefined}>
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
          <span className="flex items-center gap-2 font-semibold">
            <Wand2 className="h-4 w-4 text-primary" aria-hidden />
            Generate new questions
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
        </summary>

        <form onSubmit={generate} className="space-y-4 border-t border-border p-4 sm:p-5">
          <div className="space-y-1.5">
            <label htmlFor="mq-content" className="text-sm font-medium">
              Content to turn into questions
            </label>
            <Textarea
              id="mq-content"
              ref={contentRef}
              value={content}
              onChange={(event) => setContent(event.target.value)}
              maxLength={CONTENT_MAX}
              disabled={isPending}
              placeholder="Paste the facts, definitions, or notes you want to remember…"
              aria-describedby="mq-content-hint"
              className="min-h-24"
            />
            <p id="mq-content-hint" className="text-xs text-muted-foreground">
              At least 5 characters. {content.trim().length}/{CONTENT_MAX}
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-1.5">
              <label htmlFor="mq-label" className="text-sm font-medium">
                Topic name <span className="font-normal text-muted-foreground">(optional)</span>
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
              <label htmlFor="mq-type" className="text-sm font-medium">
                Question type
              </label>
              <select
                id="mq-type"
                value={typeChoice}
                disabled={isPending}
                onChange={(event) => setTypeChoice(event.target.value)}
                aria-describedby="mq-type-hint"
                className="h-11 w-full rounded-md border bg-transparent px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm sm:h-11 md:h-9"
              >
                {QUESTION_TYPE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.value}
                  </option>
                ))}
              </select>
              <p id="mq-type-hint" className="text-xs text-muted-foreground">
                {typeHint}
              </p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="mq-count" className="text-sm font-medium">
                How many
              </label>
              <select
                id="mq-count"
                value={String(count)}
                disabled={isPending}
                onChange={(event) =>
                  setCount(event.target.value === AUTO_COUNT ? AUTO_COUNT : (Number(event.target.value) as CountChoice))
                }
                aria-describedby="mq-count-hint"
                className="h-11 w-full rounded-md border bg-transparent px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm sm:h-11 md:h-9"
              >
                <option value={AUTO_COUNT}>Auto (3 to 8, based on content)</option>
                {COUNT_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option} questions
                  </option>
                ))}
              </select>
              <p id="mq-count-hint" className="text-xs text-muted-foreground">
                Auto picks the number the content supports.
              </p>
            </div>
          </div>

          {typeChoice === OTHER_QUESTION_TYPE && (
            <div className="space-y-1.5">
              <label htmlFor="mq-custom-type" className="text-sm font-medium">
                Describe your question type
              </label>
              <Input
                id="mq-custom-type"
                value={customType}
                maxLength={CUSTOM_TYPE_MAX}
                disabled={isPending}
                onChange={(event) => setCustomType(event.target.value)}
                placeholder="e.g. Match the cause to its effect"
              />
              <p className="text-xs text-muted-foreground">Up to {CUSTOM_TYPE_MAX} characters.</p>
            </div>
          )}

          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">Your text is sent to the AI model set up for your account.</p>
            <div className="flex flex-col gap-2 sm:items-end">
              {isPending && (
                <p role="status" className="text-xs text-muted-foreground">
                  Writing questions from your text. Please wait.
                </p>
              )}
              <Button type="submit" disabled={!canGenerate} className="h-11 w-full gap-2 sm:h-11 md:h-9 sm:w-auto">
                {isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Wand2 className="h-4 w-4" aria-hidden />}
                {isPending ? "Writing questions…" : "Generate questions"}
              </Button>
            </div>
          </div>
        </form>
      </details>

      <AddQuestionForm
        topics={topics}
        onAdded={(question, addedAsOf) => {
          setItems((prev) => [question, ...prev]);
          setAsOf(addedAsOf);
          setNotice("Added 1 question to your bank.");
          setPage(0);
        }}
      />

      {notice && (
        <p data-notice role="status" className="flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">
          <Check className="h-4 w-4 shrink-0 text-primary" aria-hidden />
          {notice}
        </p>
      )}

      {items.length === 0 ? (
        <EmptyState
          icon={Brain}
          title="No questions yet"
          action={
            <Button type="button" variant="outline" className="h-11 gap-2 sm:h-11 md:h-9" disabled={isPending} onClick={useExample}>
              <Wand2 className="h-4 w-4" aria-hidden />
              Use the water cycle example
            </Button>
          }
        >
          <p>
            Paste notes above, or write your own. The example fills the form. Nothing is sent to the AI until you press Generate.
          </p>
        </EmptyState>
      ) : (
        <div className="space-y-3">
          <TopicShelves
            items={items}
            asOf={asOf}
            selected={topic === ALL_TOPICS ? null : topic}
            onSelect={(next) => {
              setTopic(next ?? ALL_TOPICS);
              setPage(0);
            }}
          />

          <div className="grid gap-3 max-md:gap-2 md:grid-cols-[1fr_220px]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input
                aria-label="Search questions"
                value={filter}
                onChange={(event) => {
                  setFilter(event.target.value);
                  setPage(0);
                }}
                placeholder="Search questions and answers"
                enterKeyHint="search"
                className="h-11 pl-9 sm:h-11 md:h-8"
              />
            </div>
            <select
              aria-label="Filter by topic"
              value={topic}
              onChange={(event) => {
                setTopic(event.target.value);
                setPage(0);
              }}
              className="h-11 w-full rounded-md border bg-transparent px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm sm:h-11 md:h-9"
            >
              <option value={ALL_TOPICS}>All topics</option>
              {topics.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          {topic !== ALL_TOPICS && (
            <Button asChild variant="outline" className="h-11 gap-2 sm:h-11 md:h-9 max-md:hidden">
              <Link href={`/remember/memory-quiz?topic=${encodeURIComponent(topic)}`}>
                <Play className="h-4 w-4" aria-hidden />
                Quiz this topic
              </Link>
            </Button>
          )}

          {filtered.length === 0 ? (
            <p className="text-sm text-muted-foreground">No questions match your search or topic.</p>
          ) : (
            <>
              <p className="text-sm text-muted-foreground" role="status">
                Showing {firstShown}–{lastShown} of {filtered.length}
              </p>
              <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
                {pageItems.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={`/remember/memory-questions/${item.id}`}
                      className="flex min-h-14 items-start justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                    >
                      <div className="min-w-0 space-y-1.5">
                        <p className="line-clamp-2 break-words font-medium leading-snug">{item.question}</p>
                        <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                          <span>{item.label}</span>
                          {item.questionType && (
                            <>
                              <span aria-hidden>·</span>
                              <span>{item.questionType}</span>
                            </>
                          )}
                          <span aria-hidden>·</span>
                          <span>{formatDue(item.dueAt, asOf)}</span>
                          <span aria-hidden>·</span>
                          <span>{recallLabel(item)}</span>
                        </p>
                      </div>
                      <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>

              {pageCount > 1 && (
                <nav aria-label="Question pages" className="flex items-center justify-between gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 gap-1.5 sm:h-11 md:h-9"
                    disabled={currentPage === 0}
                    onClick={() => setPage(currentPage - 1)}
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden />
                    Previous
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    Page {currentPage + 1} of {pageCount}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 gap-1.5 sm:h-11 md:h-9"
                    disabled={currentPage >= pageCount - 1}
                    onClick={() => setPage(currentPage + 1)}
                  >
                    Next
                    <ChevronRight className="h-4 w-4" aria-hidden />
                  </Button>
                </nav>
              )}
            </>
          )}
        </div>
      )}

      {items.length > 0 && (
        <div data-quiz-bar className="max-md:sticky max-md:bottom-0 max-md:z-10 max-md:-mx-4 max-md:border-t max-md:border-border max-md:bg-background max-md:px-4 max-md:pt-3 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:max-md:-mx-6 sm:max-md:px-6 md:hidden">
          <Button asChild className="h-11 w-full gap-2 sm:h-11">
            <Link
              href={topic === ALL_TOPICS ? "/remember/memory-quiz" : `/remember/memory-quiz?topic=${encodeURIComponent(topic)}`}
            >
              <Play className="h-4 w-4 shrink-0" aria-hidden />
              {topic === ALL_TOPICS ? (dueCount > 0 ? `Start quiz (${dueCount} due)` : "Start quiz") : "Quiz this topic"}
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}
