"use client";
/** Latest scores against earlier ones, the history, and deleting it. */
import { useState, useTransition } from "react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { deleteCheckHistoryAction } from "../actions";
import { compare, describeScore, METRICS, signed, type CheckResult } from "../lib/check";

// Fixed locale and zone, so server and client render the same text.
const DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const dateOf = (result: CheckResult) => DATE.format(new Date(result.at));

export function Results({ history, onCleared }: { history: CheckResult[]; onCleared: () => void }) {
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  const latest = history.at(-1);
  if (!latest) return null;
  const count = `${history.length} check-in${history.length > 1 ? "s" : ""}`;

  const clear = () =>
    startTransition(async () => {
      const result = await deleteCheckHistoryAction().catch(() => ({ ok: false }));
      setFailed(!result.ok);
      if (result.ok) onCleared();
    });

  return (
    <div className="space-y-4">
      <section aria-labelledby="latest" className="space-y-3 rounded-xl border bg-card p-4">
        <h2 id="latest" className="font-semibold">
          Latest scores, {dateOf(latest)}
        </h2>
        <dl className="grid gap-3 sm:grid-cols-2">
          {METRICS.map(({ key, title, unit }) => {
            const { fromFirst, fromPrevious } = compare(history, key);
            return (
              <div key={key} className="rounded-lg border p-3">
                <dt className="text-sm text-muted-foreground">
                  {title} <span className="text-xs">({unit})</span>
                </dt>
                <dd className="text-xl font-bold">{describeScore(latest, key)}</dd>
                <dd className="text-sm text-muted-foreground">
                  {fromFirst !== null && fromPrevious !== null
                    ? `Since first: ${signed(fromFirst)}. Since previous: ${signed(fromPrevious)}.`
                    : "Nothing to compare yet."}
                </dd>
              </div>
            );
          })}
        </dl>
        <p className="text-sm text-muted-foreground">
          These are your own scores on these four tasks. This is not IQ, and not a medical or diagnostic test. Small changes are
          normal noise, and first repeats often improve just from familiarity. If you are worried about changes in your memory, see a
          doctor.
        </p>
      </section>

      <details className="rounded-xl border bg-card p-4">
        <summary className="flex min-h-11 cursor-pointer items-center rounded font-semibold focus-visible:ring-2 focus-visible:ring-ring">
          History ({count})
        </summary>
        <ol className="divide-y">
          {[...history].reverse().map((result) => (
            <li key={result.id} className="py-3">
              <p className="font-medium">{dateOf(result)}</p>
              <p className="text-sm text-muted-foreground">
                {METRICS.map(({ key, title }) => `${title}: ${describeScore(result, key)}`).join(" · ")}
              </p>
            </li>
          ))}
        </ol>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" className="mt-2 h-11" disabled={pending}>
              Delete history
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete your Brain check-in history?</AlertDialogTitle>
              <AlertDialogDescription>This removes all {count}. It cannot be undone.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="h-11">Keep it</AlertDialogCancel>
              <AlertDialogAction className="h-11" onClick={clear}>
                Delete history
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        {failed && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            The history could not be deleted. Try again.
          </p>
        )}
      </details>
    </div>
  );
}
