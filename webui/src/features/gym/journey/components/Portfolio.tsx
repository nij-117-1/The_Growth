"use client";
// src/features/gym/journey/components/Portfolio.tsx
/** Every saved attempt: filter, open, download and delete. */
import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { Download, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { deleteAttemptAction } from "../../actions";
import { APP_INFO, findExercise } from "../../catalog";
import { GYM_APPS, type GymApp } from "../../types";
import { deleteAllAttemptsAction } from "../actions";
import { toMarkdown } from "../lib/export";
import { formatDay, type WorkItem } from "../lib/progress";
import { ProgressSummary } from "./ProgressSummary";

const PAGE = 30;

export function Portfolio({ initial, today, extraDays }: { initial: WorkItem[]; today: string; extraDays?: string[] }) {
  const [items, setItems] = useState(initial);
  const [filter, setFilter] = useState<GymApp | "all">("all");
  const [shown, setShown] = useState(PAGE);
  const [confirmId, setConfirmId] = useState("");
  const [allOpen, setAllOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const statusRef = useRef<HTMLParagraphElement>(null);

  const visible = filter === "all" ? items : items.filter((item) => item.app === filter);

  const run = (work: () => Promise<void>) => {
    setError("");
    setStatus("");
    startTransition(async () => {
      try {
        await work();
      } catch {
        setError("Could not delete. Try again.");
      }
    });
  };

  const remove = (item: WorkItem) =>
    run(async () => {
      const result = await deleteAttemptAction(item.id);
      if (!result.ok) return setError(result.error);
      setItems((list) => list.filter((other) => other.id !== item.id));
      setStatus(`Deleted “${item.title}” from ${formatDay(item.day)}.`);
      statusRef.current?.focus();
    });

  const removeAll = () =>
    run(async () => {
      const result = await deleteAllAttemptsAction(typed.trim().toUpperCase());
      if (!result.ok) return setError(result.error);
      setItems([]);
      setAllOpen(false);
      setStatus("All saved work was deleted.");
    });

  const download = () => {
    const url = URL.createObjectURL(new Blob([toMarkdown(visible, today)], { type: "text/markdown;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `mind-gym-${filter === "all" ? "work" : filter}-${today}.md`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  const announcement = (
    <p ref={statusRef} tabIndex={-1} role="status" className={status ? "text-sm text-muted-foreground" : "sr-only"}>
      {status}
    </p>
  );

  if (items.length === 0) {
    return (
      <div className="space-y-3">
        {announcement}
        <section className="space-y-3 rounded-xl border bg-card p-6">
          <h2 className="font-semibold">Nothing saved yet</h2>
          <p className="text-sm text-muted-foreground">
            Finish one exercise and it appears here, for example a short list of ideas or a photo sketch with feedback.
          </p>
          <Button asChild className="h-11">
            <Link href="/gym">Try today’s exercise</Link>
          </Button>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ProgressSummary items={items} today={today} extraDays={extraDays} />

      <section aria-labelledby="gym-saved" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="gym-saved" className="text-lg font-semibold">Saved attempts</h2>
          <Button className="h-11 sm:h-9" onClick={download} disabled={visible.length === 0}>
            <Download aria-hidden="true" />
            Download {filter === "all" ? "all" : APP_INFO[filter].title} ({visible.length})
          </Button>
        </div>

        <div role="group" aria-label="Filter by area" className="flex flex-wrap gap-2">
          {(["all", ...GYM_APPS] as const).map((app) => (
            <Button
              key={app}
              variant={filter === app ? "secondary" : "outline"}
              aria-pressed={filter === app}
              className="h-11 sm:h-9"
              onClick={() => {
                setFilter(app);
                setShown(PAGE);
              }}
            >
              {app === "all" ? "All" : APP_INFO[app].title}
            </Button>
          ))}
        </div>

        {announcement}
        {error && !allOpen && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {visible.length === 0 && filter !== "all" && (
          <p className="text-sm text-muted-foreground">
            Nothing saved in {APP_INFO[filter].title} yet.{" "}
            <Link href={APP_INFO[filter].href} className="underline underline-offset-4 pointer-coarse:py-3">
              Open {APP_INFO[filter].title}
            </Link>
          </p>
        )}

        <ul className="space-y-2">
          {visible.slice(0, shown).map((item) => (
            <li key={item.id}>
              <details className="rounded-lg border bg-card px-3">
                <summary className="min-h-11 cursor-pointer py-3 text-sm">
                  <span className="font-medium">{item.title}</span>
                  <span className="text-muted-foreground"> · {APP_INFO[item.app].title} · {formatDay(item.day)}</span>
                  <span className="block truncate text-muted-foreground">{item.response.slice(0, 120)}</span>
                </summary>
                <div className="space-y-3 pb-3 text-sm">
                  {item.field && <p className="text-muted-foreground">Field: {item.field}</p>}
                  <div>
                    <h3 className="font-medium">Task</h3>
                    <p className="break-words whitespace-pre-wrap text-muted-foreground">{item.prompt}</p>
                  </div>
                  <div>
                    <h3 className="font-medium">Your attempt</h3>
                    <p className="break-words whitespace-pre-wrap">{item.response}</p>
                  </div>
                  {item.feedback && (
                    <div className="space-y-1">
                      <h3 className="font-medium">AI feedback <span className="font-normal text-muted-foreground">(can be wrong)</span></h3>
                      {([["What worked", item.feedback.strength], ["Improve", item.feedback.improve], ["Try next", item.feedback.nextStep], ["Example", item.feedback.example]] as const).map(
                        ([label, value]) => value && (
                          <p key={label} className="break-words whitespace-pre-wrap text-muted-foreground">
                            <span className="font-medium">{label}: </span>
                            {value}
                          </p>
                        ),
                      )}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {findExercise(item.exerciseId) && (
                      <Button asChild variant="outline" className="h-11 sm:h-9">
                        <Link href={`/gym/x/${item.exerciseId}`}>Practise this again</Link>
                      </Button>
                    )}
                    <Button
                      variant={confirmId === item.id ? "destructive" : "ghost"}
                      className="h-auto min-h-11 whitespace-normal sm:min-h-9"
                      disabled={pending}
                      onClick={() => (confirmId === item.id ? remove(item) : setConfirmId(item.id))}
                      onBlur={() => setConfirmId("")}
                    >
                      <Trash2 aria-hidden="true" />
                      {confirmId === item.id ? `Tap again to delete “${item.title}”, ${formatDay(item.day)}` : "Delete"}
                    </Button>
                  </div>
                </div>
              </details>
            </li>
          ))}
        </ul>
        {visible.length > shown && (
          <Button variant="outline" className="h-11" onClick={() => setShown((value) => value + PAGE)}>
            Show more ({visible.length - shown} left)
          </Button>
        )}
      </section>

      <AlertDialog
        open={allOpen}
        onOpenChange={(open) => {
          setAllOpen(open);
          setTyped("");
          setError("");
        }}
      >
        <div className="border-t pt-4">
          <AlertDialogTrigger asChild>
            <Button variant="ghost" className="h-11 text-destructive sm:h-9">
              <Trash2 aria-hidden="true" />
              Delete all my work…
            </Button>
          </AlertDialogTrigger>
        </div>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete all {items.length} saved attempts?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes every attempt and its feedback in Create, Studio, Think and Feel, your emotion check-ins, calm notes and ratings, and your Think trainer progress. It cannot be undone. The download does not include check-ins or trainer progress.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <label className="block space-y-1 text-sm font-medium">
            Type DELETE to confirm
            <Input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoCapitalize="characters" className="h-11" />
          </label>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11 sm:h-9">Keep my work</AlertDialogCancel>
            <Button
              variant="destructive"
              className="h-11 sm:h-9"
              disabled={pending || typed.trim().toUpperCase() !== "DELETE"}
              onClick={removeAll}
            >
              {pending ? "Deleting…" : "Delete everything"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
