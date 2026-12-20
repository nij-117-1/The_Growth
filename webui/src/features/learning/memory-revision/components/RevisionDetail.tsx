// src/features/learning/memory-revision/components/RevisionDetail.tsx
/**
 * One saved memory set: its cards, when it is due next, and the revision controls.
 * "Remembered" lengthens the gap before the next review. "Needs practice" brings
 * it back soon. A review before the set is due is early: it is recorded and marked,
 * and the schedule does not move on a "Remembered".
 * "Try recall first" hides the memory hooks until the learner reveals them.
 * The title and hooks can be edited in place.
 */
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AlertTriangle, ArrowLeft, Check, ChevronDown, Loader2, Plus, RotateCcw, Trash2, X } from "lucide-react";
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
import { deleteMemorySetAction, reviewMemorySetAction, setMemorySetProgressAction, updateMemorySetAction } from "../actions/crud";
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

/** Describes a saved review. `now` is read in an event callback, never during render. */
function reviewNotice(updated: MemorySet, remembered: boolean, now: number): string {
  if (updated.lastReviewEarly) {
    return remembered ? EARLY_NOTE : "Early review recorded. This set comes back for revision soon.";
  }
  if (!remembered) return "Recorded. This set comes back for revision soon.";
  const days = Math.max(1, Math.round((Date.parse(updated.dueAt) - now) / DAY_MS));
  return `Recorded. Next revision in ${days} ${days === 1 ? "day" : "days"}.`;
}

export function RevisionDetail({ initialSet, asOf }: { initialSet: MemorySet; asOf: number }) {
  const router = useRouter();
  const [set, setSet] = useState<MemorySet>(initialSet);
  // The clock used for due labels. Moves forward after each saved change.
  const [clock, setClock] = useState(asOf);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [recallFirst, setRecallFirst] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [draft, setDraft] = useState<{ title: string; hooks: HookDraft[] } | null>(null);
  const [isPending, startTransition] = useTransition();
  const technique = set.technique_used?.trim() || set.technique;
  const steps = toRetentionSteps(set.retention_plan);
  const isEarly = Date.parse(set.dueAt) > clock;
  const hideHooks = recallFirst && !revealed;
  // Inline checks for the edit form. The server rejects the same cases; these show the fix next to the field.
  const titleMissing = draft !== null && draft.title.trim() === "";
  const hookIncomplete = draft !== null && draft.hooks.some((item) => !item.concept.trim() || !item.hook.trim());

  function review(remembered: boolean) {
    setError(null);
    setNotice(null);
    setConfirmingDelete(false);
    startTransition(async () => {
      try {
        const updated = await reviewMemorySetAction(set.id, remembered);
        const now = Date.now();
        setSet(updated);
        setClock(now);
        // In recall-first mode the next attempt starts with the hooks hidden again.
        setRevealed(false);
        setNotice(reviewNotice(updated, remembered, now));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not save your review. Please try again.");
      }
    });
  }

  /** Marks one retention step done or not done. The saved set is updated before the list changes. */
  function toggleStep(index: number) {
    const done = new Set(set.completed_steps ?? []);
    if (done.has(index)) done.delete(index);
    else done.add(index);
    const nextDone = [...done].sort((a, b) => a - b);
    setError(null);
    startTransition(async () => {
      try {
        const updated = await setMemorySetProgressAction(set.id, nextDone);
        setSet(updated);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not save your progress. Please try again.");
      }
    });
  }

  function toggleRecallFirst(on: boolean) {
    setRecallFirst(on);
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
        const updated = await updateMemorySetAction(set.id, { title: draft.title, memory_hooks: draft.hooks });
        setSet(updated);
        setDraft(null);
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
        const ok = await deleteMemorySetAction(set.id);
        if (ok) {
          router.push("/learning/memory-revision");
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

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <Link href="/learning/memory-revision" className="inline-flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground sm:min-h-0">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        All saved sets
      </Link>

      <header className="space-y-2">
        <h1 className="break-words text-xl font-bold tracking-tight sm:text-2xl">{set.title}</h1>
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Badge variant="secondary">{technique}</Badge>
          <span>{dueLabel(set.dueAt, clock)}</span>
          <span aria-hidden>·</span>
          <span>{reviewed ? `Remembered ${set.timesRemembered} of ${set.timesReviewed} reviews` : "Not reviewed yet"}</span>
        </div>
      </header>

      {!draft && (
        <label className="flex min-h-11 w-fit cursor-pointer items-center gap-2 text-sm sm:min-h-0">
          <input
            type="checkbox"
            className="h-4 w-4 accent-primary"
            checked={recallFirst}
            onChange={(event) => toggleRecallFirst(event.target.checked)}
          />
          Try recall first
        </label>
      )}

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>{error}</span>
        </div>
      )}

      {notice && !error && (
        <p role="status" className="flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400">
          <Check className="h-4 w-4 shrink-0" aria-hidden />
          {notice}
        </p>
      )}

      {draft ? (
        <Card>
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
                      className="size-11 sm:size-8"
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
              <Button type="button" variant="outline" className="h-11 gap-2 sm:h-9" disabled={isPending} onClick={addHook}>
                <Plus className="h-4 w-4" aria-hidden />
                Add hook
              </Button>
            </fieldset>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" className="h-11 sm:h-9" disabled={isPending} onClick={() => setDraft(null)}>
                Cancel
              </Button>
              <Button type="button" className="h-11 gap-2 sm:h-9" disabled={isPending || titleMissing || hookIncomplete} onClick={saveEdit}>
                {isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                {isPending ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {hideHooks && (
            <Card className="border-dashed">
              <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                <p className="text-sm text-muted-foreground">Try to recall the set from its title. The hooks stay hidden until you reveal them.</p>
                <Button type="button" className="h-11 sm:h-9" onClick={() => setRevealed(true)}>
                  I&apos;ve tried to recall
                </Button>
              </CardContent>
            </Card>
          )}

          {!hideHooks && (
            <Card className="border-primary/30 bg-primary/5">
              <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                <div className="space-y-1">
                  <p className="text-sm font-medium">How well did you remember these?</p>
                  {isEarly && <p className="text-xs text-muted-foreground">{EARLY_NOTE}</p>}
                  {isPending && <span role="status" className="sr-only">Saving your review</span>}
                </div>
                <div className="grid gap-2 sm:flex">
                  <Button type="button" variant="outline" className="h-11 gap-2" disabled={isPending} onClick={() => review(false)}>
                    <X className="h-4 w-4" aria-hidden />
                    Needs practice
                  </Button>
                  <Button type="button" className="h-11 gap-2" disabled={isPending} onClick={() => review(true)}>
                    {isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Check className="h-4 w-4" aria-hidden />}
                    Remembered
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          <div className={`space-y-4 ${isPending ? "opacity-70" : ""}`}>
            {set.explanation.trim() && (
              <Card>
                <CardContent className="min-w-0 space-y-3 p-4 sm:p-5">
                  <h2 className="text-base font-semibold tracking-tight">Main knowledge</h2>
                  <p className="text-xs text-muted-foreground">{explanationTitle(set)}</p>
                  <MarkdownContent content={set.explanation} listen={false} />
                </CardContent>
              </Card>
            )}

            {steps.length > 0 && (
              <Card>
                <CardContent className="min-w-0 space-y-4 p-4 sm:p-5">
                  <h2 className="text-base font-semibold tracking-tight">Retention plan</h2>
                  <RetentionPlanList
                    steps={steps}
                    completed={new Set(set.completed_steps ?? [])}
                    onToggle={toggleStep}
                  />
                </CardContent>
              </Card>
            )}

            {/* The breakdown is closed by default so the page stays short. In recall-first mode it stays hidden until revealed. */}
            {!hideHooks && (
              <details className="group rounded-xl border border-border bg-card">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-semibold hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                  <span>
                    Show breakdown
                    <span className="ml-2 text-sm font-normal text-muted-foreground">{set.memory_hooks.length} memory hooks</span>
                  </span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <div className="min-w-0 space-y-3 px-4 pb-4">
                  <MarkdownContent content={buildHooksMarkdown(set)} layout="cards" />
                </div>
              </details>
            )}
          </div>

          {/* Delete sits apart from the routine actions. Its confirm names the set and wraps on small screens. */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <Button
              type="button"
              variant={confirmingDelete ? "destructive" : "ghost"}
              className="h-auto min-h-11 max-w-full gap-2 whitespace-normal py-2 text-left sm:min-h-9"
              disabled={isPending}
              onClick={remove}
            >
              {confirmingDelete ? <RotateCcw className="h-4 w-4 shrink-0" aria-hidden /> : <Trash2 className="h-4 w-4 shrink-0" aria-hidden />}
              {confirmingDelete ? `Tap again to delete “${set.title}”` : "Delete set"}
            </Button>
            <div className="ml-auto flex gap-2">
              {confirmingDelete && (
                <Button type="button" variant="outline" className="h-11 gap-2 sm:h-9" disabled={isPending} onClick={() => setConfirmingDelete(false)}>
                  Cancel
                </Button>
              )}
              {!confirmingDelete && (
                <Button type="button" variant="outline" className="h-11 gap-2 sm:h-9" disabled={isPending} onClick={startEdit}>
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
