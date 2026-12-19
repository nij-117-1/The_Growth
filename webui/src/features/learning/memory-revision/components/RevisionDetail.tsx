// src/features/learning/memory-revision/components/RevisionDetail.tsx
/**
 * One saved memory set: its cards, when it is due next, and the revision controls.
 * "Remembered" lengthens the gap before the next review. "Needs practice" brings
 * it back soon.
 */
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AlertTriangle, ArrowLeft, Check, Loader2, RotateCcw, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { MemoryProcessResult } from "@/features/learning/memory-helper/components/results/MemoryProcessResult";
import { deleteMemorySetAction, reviewMemorySetAction } from "../actions/crud";
import type { MemorySet } from "../types";

function dueLabel(dueAt: string, asOf: number): string {
  if (Date.parse(dueAt) <= asOf) return "Due for revision now";
  return `Next revision ${new Date(dueAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}`;
}

export function RevisionDetail({ initialSet, asOf }: { initialSet: MemorySet; asOf: number }) {
  const router = useRouter();
  const [set, setSet] = useState<MemorySet>(initialSet);
  const [error, setError] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [isPending, startTransition] = useTransition();
  const technique = set.technique_used?.trim() || set.technique;

  function review(remembered: boolean) {
    setError(null);
    startTransition(async () => {
      try {
        setSet(await reviewMemorySetAction(set.id, remembered));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not save your review. Please try again.");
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
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{set.title}</h1>
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Badge variant="secondary">{technique}</Badge>
          <span>{dueLabel(set.dueAt, asOf)}</span>
          <span aria-hidden>·</span>
          <span>{reviewed ? `Remembered ${set.timesRemembered} of ${set.timesReviewed} reviews` : "Not reviewed yet"}</span>
        </div>
      </header>

      <Card className="border-primary/30 bg-primary/5">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <p className="text-sm font-medium">How well did you remember these?</p>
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

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>{error}</span>
        </div>
      )}

      <section aria-label="Saved memory set" className={isPending ? "opacity-70" : undefined}>
        <MemoryProcessResult result={set} />
      </section>

      <div className="flex justify-end">
        <Button
          type="button"
          variant={confirmingDelete ? "destructive" : "ghost"}
          className="h-11 gap-2 sm:h-9"
          disabled={isPending}
          onClick={remove}
        >
          {confirmingDelete ? <RotateCcw className="h-4 w-4" aria-hidden /> : <Trash2 className="h-4 w-4" aria-hidden />}
          {confirmingDelete ? "Tap again to delete this set" : "Delete set"}
        </Button>
      </div>
    </div>
  );
}
