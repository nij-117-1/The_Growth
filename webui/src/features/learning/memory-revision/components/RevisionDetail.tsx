// src/features/learning/memory-revision/components/RevisionDetail.tsx
// Adopted design (design-lab, 2026-12-30). Differs on purpose: one heading with the set title, left-aligned with the other Remember pages; a typed recall box before the reveal that pre-ticks the missed items (word check, not saved, not sent to a model); the set's place in today's queue shown in the header; "keeps date" instead of "no change" on early grades.
/**
 * One saved memory set. A due set opens in test mode: recall from the title, reveal the facts
 * and hooks, then grade. A set that is not due opens revealed, for reading.
 * Four grades (Again, Hard, Good, Easy; keys 1 to 4) schedule the next review with
 * lib/scheduler.ts, and each button shows the gap it would give. A review before the set
 * is due is early: it is recorded and marked, and only "Again" moves the schedule.
 * Items ticked as missed are added to the question bank (due now) after the grade is saved.
 * After a grade the panel shows the next step, so a set cannot be graded twice by accident.
 * The title and hooks can be edited in place.
 */
"use client";

import { unwrap } from "@/features/learning/memory-helper/lib/action-result";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { AlertTriangle, ArrowLeft, Check, Loader2, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Textarea } from "@/components/ui/textarea";
import { buildHooksMarkdown, explanationTitle } from "@/features/learning/memory-helper/components/results/MemoryProcessResult";
import { RetentionPlanList } from "@/features/learning/memory-helper/components/results/RetentionPlanList";
import { toRetentionSteps } from "@/features/learning/memory-helper/lib/plan";
import {
  addMissedItemsAction,
  deleteMemorySetAction,
  gradeMemorySetAction,
  setMemorySetProgressAction,
  updateMemorySetAction,
  type DueQueueView,
} from "../actions/crud";
import { missedMessage } from "../lib/missed";
import { matchRecall } from "../lib/recall";
import { schedulerStateOf } from "../lib/review-set";
import { formatInterval, GRADES, previewIntervals, type Grade } from "../lib/scheduler";
import type { MemorySet } from "../types";

const DAY_MS = 86_400_000;
const EARLY_NOTE = "Early review. The schedule is unchanged.";

interface HookDraft {
  concept: string;
  hook: string;
}

function dueLabel(dueAt: string, asOf: number): string {
  if (Date.parse(dueAt) <= asOf) return "Due for revision now";
  return `Next revision ${new Date(dueAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}`;
}

const GRADE_META: Record<Grade, { label: string; key: string; variant: "outline" | "default" }> = {
  again: { label: "Again", key: "1", variant: "outline" },
  hard: { label: "Hard", key: "2", variant: "outline" },
  good: { label: "Good", key: "3", variant: "default" },
  easy: { label: "Easy", key: "4", variant: "outline" },
};

/** Describes a saved review. `now` is read in an event callback, never during render. */
function reviewNotice(updated: MemorySet, grade: Grade, now: number): string {
  if (updated.lastReviewEarly && grade !== "again") return EARLY_NOTE;
  const days = (Date.parse(updated.dueAt) - now) / DAY_MS;
  return `Recorded. Next revision in ${formatInterval(days)}.`;
}

export function RevisionDetail({ initialSet, asOf, initialQueue }: { initialSet: MemorySet; asOf: number; initialQueue: DueQueueView }) {
  const router = useRouter();
  const [set, setSet] = useState<MemorySet>(initialSet);
  // The clock used for due labels. Moves forward after each saved change.
  const [clock, setClock] = useState(asOf);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  // Active recall by default when the set is due.
  const [revealed, setRevealed] = useState(() => Date.parse(initialSet.dueAt) > asOf);
  // What the learner typed from memory before the reveal. Kept in this view only; never saved or sent.
  const [recall, setRecall] = useState("");
  // Hook indexes the typed recall covered, or null when nothing was typed before the reveal.
  const [recalled, setRecalled] = useState<number[] | null>(null);
  const [graded, setGraded] = useState(false);
  const [draft, setDraft] = useState<{ title: string; hooks: HookDraft[] } | null>(null);
  // Hook indexes ticked as missed, and what happened when they were sent to the question bank.
  const [missed, setMissed] = useState<number[]>([]);
  const [missedResult, setMissedResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [queue, setQueue] = useState<DueQueueView>(initialQueue);
  const [isPending, startTransition] = useTransition();
  const gradeRef = useRef<(grade: Grade) => void>(() => {});
  const technique = set.technique_used?.trim() || set.technique;
  const steps = toRetentionSteps(set.retention_plan);
  const isEarly = Date.parse(set.dueAt) > clock;
  const hideHooks = !revealed;
  // Inline checks for the edit form. The server rejects the same cases; these show the fix next to the field.
  const titleMissing = draft !== null && draft.title.trim() === "";
  const hookIncomplete = draft !== null && draft.hooks.some((item) => !item.concept.trim() || !item.hook.trim());

  const previews = useMemo(() => previewIntervals(schedulerStateOf(set), new Date(clock)), [set, clock]);
  const nextInQueue = queue.items.find((item) => item.id !== set.id) ?? null;

  function review(grade: Grade) {
    setError(null);
    setNotice(null);
    setConfirmingDelete(false);
    startTransition(async () => {
      try {
        const { set: updated, queue: nextQueue } = unwrap(await gradeMemorySetAction(set.id, grade));
        const now = nextQueue.asOf;
        setSet(updated);
        setQueue(nextQueue);
        setClock(now);
        setGraded(true);
        setNotice(reviewNotice(updated, grade, now));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not save your review. Please try again.");
        return;
      }
      await sendMissed();
    });
  }

  async function sendMissed() {
    setMissedResult(null);
    if (missed.length === 0) return;
    try {
      const { added, reset } = unwrap(await addMissedItemsAction(set.id, missed));
      setMissedResult({ ok: true, text: missedMessage(added, reset) });
    } catch (err) {
      const reason = err instanceof Error ? err.message : "Please try again.";
      setMissedResult({ ok: false, text: `Your grade is saved, but the missed items were not added to the question bank. ${reason}` });
    }
  }

  function toggleMissed(index: number) {
    setMissed((current) => (current.includes(index) ? current.filter((i) => i !== index) : [...current, index]));
  }

  // Keyboard shortcuts 1 to 4 grade the set while the hooks are visible and no field has focus.
  useEffect(() => {
    gradeRef.current = review;
  });
  const shortcutsOn = !draft && !hideHooks && !graded && !isPending;
  useEffect(() => {
    if (!shortcutsOn) return;
    function onKey(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const isCheckbox = target instanceof HTMLInputElement && target.type === "checkbox";
      if (target && !isCheckbox && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
      const grade = GRADES.find((g) => GRADE_META[g].key === event.key);
      if (grade) {
        event.preventDefault();
        gradeRef.current(grade);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shortcutsOn]);

  /** Marks one retention step done or not done. The saved set is updated before the list changes. */
  function toggleStep(index: number) {
    const done = new Set(set.completed_steps ?? []);
    if (done.has(index)) done.delete(index);
    else done.add(index);
    const nextDone = [...done].sort((a, b) => a - b);
    setError(null);
    startTransition(async () => {
      try {
        const updated = unwrap(await setMemorySetProgressAction(set.id, nextDone));
        setSet(updated);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not save your progress. Please try again.");
      }
    });
  }

  /** Shows the facts. A typed recall is checked once here, and the items it did not cover are ticked as missed. */
  function reveal() {
    const typed = recall.trim();
    if (typed) {
      const result = matchRecall(typed, set.memory_hooks);
      setRecalled(result.mentioned);
      setMissed(result.missed);
    } else {
      setRecalled(null);
    }
    setRevealed(true);
  }

  function testMyself() {
    setNotice(null);
    setGraded(false);
    setMissed([]);
    setMissedResult(null);
    setRecall("");
    setRecalled(null);
    setRevealed(false);
  }

  function startEdit() {
    setError(null);
    setNotice(null);
    setConfirmingDelete(false);
    setDraft({ title: set.title, hooks: set.memory_hooks.map((item) => ({ concept: item.concept, hook: item.hook })) });
  }

  function updateHook(index: number, patch: Partial<HookDraft>) {
    setDraft((current) =>
      current && {
        ...current,
        hooks: current.hooks.map((item, i) => (i === index ? { ...item, ...patch } : item)),
      },
    );
  }

  function removeHook(index: number) {
    setDraft((current) => current && { ...current, hooks: current.hooks.filter((_, i) => i !== index) });
  }

  function addHook() {
    setDraft((current) => current && { ...current, hooks: [...current.hooks, { concept: "", hook: "" }] });
  }

  function saveEdit() {
    if (!draft) return;
    setError(null);
    startTransition(async () => {
      try {
        const updated = unwrap(await updateMemorySetAction(set.id, { title: draft.title, memory_hooks: draft.hooks }));
        setSet(updated);
        setDraft(null);
        setMissed([]);
        setNotice("Changes saved.");
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not save your changes. Please try again.");
      }
    });
  }

  function remove() {
    if (!confirmingDelete) {
      setConfirmingDelete(true);
      return;
    }
    setError(null);
    startTransition(async () => {
      try {
        const ok = unwrap(await deleteMemorySetAction(set.id));
        if (ok) {
          router.push("/remember/memory-revision/sets");
          router.refresh();
        } else {
          setError("This set was already removed.");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not delete this set.");
      }
    });
  }

  const reviewed = set.timesReviewed > 0;
  // Where this set sits in today's due queue (1-based), shown only while it is waiting to be graded.
  const duePosition = isEarly || graded ? -1 : queue.items.findIndex((item) => item.id === set.id);

  return (
    <div className="w-full max-w-4xl space-y-6">
      <Link href="/remember/memory-revision/sets" className="inline-flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground md:min-h-0">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        All saved sets
      </Link>

      <header className="space-y-2">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Spaced Revision</p>
        <h1 className="break-words text-xl font-bold tracking-tight sm:text-2xl">{set.title}</h1>
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Badge variant="secondary">{technique}</Badge>
          <span>{dueLabel(set.dueAt, clock)}</span>
          {duePosition >= 0 && (
            <>
              <span aria-hidden>·</span>
              <span>
                Set {duePosition + 1} of {queue.count} due today
              </span>
            </>
          )}
          <span aria-hidden>·</span>
          <span>{reviewed ? `Remembered ${set.timesRemembered} of ${set.timesReviewed} reviews` : "Not reviewed yet"}</span>
        </div>
      </header>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>{error}</span>
        </div>
      )}

      {notice && !error && !graded && (
        <p role="status" className="flex items-center gap-2 text-sm text-success">
          <Check className="h-4 w-4 shrink-0" aria-hidden />
          {notice}
        </p>
      )}

      {draft ? (
        <Card className="max-md:overflow-visible">
          <CardContent className="space-y-5 p-4 sm:p-5">
            <h2 className="text-base font-semibold tracking-tight">Edit set</h2>
            <div className="space-y-2">
              <Label htmlFor="memory-set-title">Title</Label>
              <Input
                id="memory-set-title"
                value={draft.title}
                maxLength={120}
                aria-invalid={titleMissing || undefined}
                aria-describedby={titleMissing ? "memory-set-title-error" : undefined}
                onChange={(event) => setDraft((current) => current && { ...current, title: event.target.value })}
              />
              {titleMissing && (
                <p id="memory-set-title-error" className="text-sm text-destructive">
                  Add a title before saving.
                </p>
              )}
            </div>

            <fieldset className="space-y-3" aria-describedby={hookIncomplete ? "memory-hooks-error" : undefined}>
              <legend className="text-sm font-medium">Memory hooks</legend>
              {draft.hooks.map((item, index) => (
                <div key={index} className="space-y-2 rounded-lg border border-border p-3">
                  <div className="flex items-center gap-2">
                    <Input
                      aria-label={`Hook ${index + 1} concept`}
                      aria-invalid={!item.concept.trim() || undefined}
                      placeholder="Concept"
                      value={item.concept}
                      maxLength={200}
                      onChange={(event) => updateHook(index, { concept: event.target.value })}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-11 md:size-8"
                      aria-label={`Remove hook ${index + 1}`}
                      disabled={draft.hooks.length <= 1 || isPending}
                      onClick={() => removeHook(index)}
                    >
                      <X className="h-4 w-4" aria-hidden />
                    </Button>
                  </div>
                  <Textarea
                    aria-label={`Hook ${index + 1} text`}
                    aria-invalid={!item.hook.trim() || undefined}
                    placeholder="Memory hook"
                    rows={3}
                    value={item.hook}
                    maxLength={2000}
                    onChange={(event) => updateHook(index, { hook: event.target.value })}
                  />
                </div>
              ))}
              {hookIncomplete && (
                <p id="memory-hooks-error" className="text-sm text-destructive">
                  Each hook needs a concept and text. Fill in the empty fields or remove the hook.
                </p>
              )}
              <Button type="button" variant="outline" className="h-11 gap-2 sm:h-11 md:h-9" disabled={isPending} onClick={addHook}>
                <Plus className="h-4 w-4" aria-hidden />
                Add hook
              </Button>
            </fieldset>

            <div className="flex justify-end gap-2 max-md:sticky max-md:bottom-0 max-md:z-10 max-md:grid max-md:grid-cols-2 max-md:border-t max-md:border-border max-md:bg-card max-md:pt-3 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <Button type="button" variant="outline" className="h-11 sm:h-11 md:h-9" disabled={isPending} onClick={() => setDraft(null)}>
                Cancel
              </Button>
              <Button type="button" className="h-11 gap-2 sm:h-11 md:h-9" disabled={isPending || titleMissing || hookIncomplete} onClick={saveEdit}>
                {isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                {isPending ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {hideHooks ? (
            <Card className="border-primary/30 bg-primary/5">
              <CardContent className="space-y-4 p-4 sm:p-5">
                <div className="space-y-2">
                  <Label htmlFor="memory-recall">Write what you remember ({set.memory_hooks.length} items). Optional.</Label>
                  <Textarea
                    id="memory-recall"
                    rows={4}
                    maxLength={2000}
                    value={recall}
                    placeholder="Say it, or write the items from memory"
                    aria-describedby="memory-recall-note"
                    onChange={(event) => setRecall(event.target.value)}
                  />
                  <p id="memory-recall-note" className="text-xs text-muted-foreground">
                    Not saved and not sent anywhere. It is only compared with the items when you reveal them.
                  </p>
                </div>
                <Button type="button" className="h-12 max-md:w-full sm:h-12 md:h-10" onClick={reveal}>
                  {recall.trim() ? "Check and show facts and hooks" : "Show facts and hooks"}
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              <Card>
                <CardContent className="min-w-0 space-y-2 p-4 sm:p-5">
                  <h2 className="text-base font-semibold tracking-tight">What you are remembering</h2>
                  <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{set.topic}</p>
                </CardContent>
              </Card>

              <MarkdownContent content={buildHooksMarkdown(set)} layout="cards" defaultOpen />

              {recalled !== null && (
                <Card>
                  <CardContent className="space-y-1 p-4 sm:p-5">
                    <p role="status" className="text-sm font-medium">
                      Your recall covered {recalled.length} of {set.memory_hooks.length} items.
                    </p>
                    <p className="text-xs text-muted-foreground">
                      A rough word check, not a score. Items you did not cover are ticked under “Missed” below. Change them if you disagree.
                    </p>
                  </CardContent>
                </Card>
              )}

              {!graded && set.memory_hooks.length > 0 && (
                <Card>
                  <CardContent className="min-w-0 p-4 sm:p-5">
                    <fieldset className="space-y-1" disabled={isPending}>
                      <legend className="text-sm font-medium">Missed any? Tick them (optional)</legend>
                      <p className="text-xs text-muted-foreground">
                        When you grade the set, ticked items join your question bank as single questions, due now.
                      </p>
                      {set.memory_hooks.map((item, index) => (
                        <label key={index} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm md:min-h-8">
                          <input
                            type="checkbox"
                            className="size-4 shrink-0 accent-primary"
                            checked={missed.includes(index)}
                            onChange={() => toggleMissed(index)}
                          />
                          <span className="min-w-0 break-words">{item.concept}</span>
                        </label>
                      ))}
                    </fieldset>
                  </CardContent>
                </Card>
              )}

              {/* Phones: pinned to the bottom while the hooks are read, so grading is always in reach. */}
              <Card className="border-primary/30 bg-primary/5 max-md:sticky max-md:bottom-2 max-md:z-10 max-md:bg-card max-md:py-3 max-md:shadow-lg">
                <CardContent className="space-y-3 p-4 max-md:space-y-2 max-md:px-3 max-md:py-0 sm:p-5">
                  {graded ? (
                    <div className="space-y-2">
                    {missedResult ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <p role={missedResult.ok ? "status" : "alert"} className={missedResult.ok ? undefined : "text-destructive"}>
                          {missedResult.text}
                        </p>
                        {!missedResult.ok && (
                          <Button type="button" variant="outline" className="h-11 sm:h-11 md:h-9" disabled={isPending} onClick={() => startTransition(sendMissed)}>
                            Try adding again
                          </Button>
                        )}
                      </div>
                    ) : (
                      isPending && missed.length > 0 && <p role="status" className="text-sm text-muted-foreground">Adding missed items…</p>
                    )}
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <p role="status" className="text-sm font-medium">
                        {notice} {nextInQueue ? `${queue.count} still due today.` : "Nothing else is due now."}
                      </p>
                      <Button asChild className="h-11 sm:h-11 md:h-9">
                        <Link href={nextInQueue ? `/remember/memory-revision/${nextInQueue.id}` : "/remember/memory-revision"}>
                          {nextInQueue ? "Next set" : "All saved sets"}
                        </Link>
                      </Button>
                    </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-medium">How well did you remember it?</p>
                        <p className="hidden text-xs text-muted-foreground sm:block">Keys 1 to 4 also work.</p>
                      </div>
                      {isEarly && <p className="text-xs text-muted-foreground">{EARLY_NOTE} Only “Again” changes it.</p>}
                      {isPending && <span role="status" className="sr-only">Saving your review</span>}
                      <div className="grid grid-cols-2 gap-2 max-md:grid-cols-4 max-md:gap-1.5 sm:grid-cols-4">
                        {GRADES.map((grade) => {
                          const meta = GRADE_META[grade];
                          const result = previews[grade];
                          const gap = result.unchanged ? "keeps date" : formatInterval(result.state.intervalDays);
                          return (
                            <Button
                              key={grade}
                              type="button"
                              variant={meta.variant}
                              className="h-auto min-h-11 flex-col gap-0.5 py-2 max-md:min-w-0 max-md:whitespace-normal max-md:px-1 sm:h-auto"
                              disabled={isPending}
                              aria-keyshortcuts={meta.key}
                              aria-label={result.unchanged ? `${meta.label}, keeps the review date` : `${meta.label}, next review in ${gap}`}
                              onClick={() => review(grade)}
                            >
                              <span className="flex items-center gap-1.5">
                                {isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
                                {meta.label}
                              </span>
                              <span className="text-xs font-normal opacity-80">{gap}</span>
                            </Button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

              <Button type="button" variant="ghost" className="h-11 sm:h-11 md:h-9" disabled={isPending} onClick={testMyself}>
                Hide and test myself again
              </Button>
            </div>
          )}

          {!hideHooks && steps.length > 0 && (
            <Card>
              <CardContent className="min-w-0 space-y-4 p-4 sm:p-5">
                <h2 className="text-base font-semibold tracking-tight">Retention plan</h2>
                <RetentionPlanList steps={steps} completed={new Set(set.completed_steps ?? [])} onToggle={toggleStep} />
              </CardContent>
            </Card>
          )}

          {!hideHooks && set.explanation.trim() && (
            <details className="rounded-xl border border-border bg-card">
              <summary className="min-h-11 cursor-pointer px-4 py-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                {explanationTitle(set)}
              </summary>
              <div className="min-w-0 px-4 pb-4">
                <MarkdownContent content={set.explanation} listen={false} />
              </div>
            </details>
          )}

          {/* Delete sits apart from the routine actions. Its confirm names the set and wraps on small screens. */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <Button
              type="button"
              variant={confirmingDelete ? "destructive" : "ghost"}
              className="h-auto min-h-11 max-w-full gap-2 whitespace-normal py-2 text-left md:min-h-9"
              disabled={isPending}
              onClick={remove}
            >
              {confirmingDelete ? <RotateCcw className="h-4 w-4 shrink-0" aria-hidden /> : <Trash2 className="h-4 w-4 shrink-0" aria-hidden />}
              {confirmingDelete ? `Tap again to delete “${set.title}”` : "Delete set"}
            </Button>
            <div className="ml-auto flex gap-2">
              {confirmingDelete && (
                <Button type="button" variant="outline" className="h-11 gap-2 sm:h-11 md:h-9" disabled={isPending} onClick={() => setConfirmingDelete(false)}>
                  Cancel
                </Button>
              )}
              {!confirmingDelete && (
                <Button type="button" variant="outline" className="h-11 gap-2 sm:h-11 md:h-9" disabled={isPending} onClick={startEdit}>
                  Edit set
                </Button>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
