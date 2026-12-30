"use client";
// Adopted design (design-lab, 2026-12-30). Differs on purpose: the home page is a loop, not a list of sets. The next
// task sits at the top with one Start button, and the round (rate, do, rate, save) happens in place, so no page change
// is needed. Task sets are the library below. History shows each finished task as a before and after rating track.
// Confidence Builder home: the round in progress first, then the next step, saved task sets and history.
// Ported from the RN practice/confidence-builder index screen.

import { useEffect, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { ArrowRight, ChevronRight, CircleCheck, HeartHandshake, Plus } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ErrorState, LoadingState } from "@/features/common/components/states";
import { listConfidenceSetsAction } from "../actions";
import { ActiveRoundCard, type SavedRound } from "./ActiveRound";
import { HistoryPanel } from "./HistoryPanel";
import { useConfidenceLog } from "../hooks/useConfidenceLog";
import { focusLabelOf, comfortOptions } from "../options";
import { nextStep, type NextStep } from "../lib/next-step";
import type { ConfidenceSet } from "../types";

// On phones the round card is taller than the screen, so the saved message that replaces it can end up out of view.
function revealOnPhone(node: HTMLElement | null) {
  if (node && window.matchMedia("(max-width: 639px)").matches) node.scrollIntoView({ block: "nearest" });
}

export function ConfidenceBuilderPage() {
  const log = useConfidenceLog();
  const [sets, setSets] = useState<ConfidenceSet[]>([]);
  const [setsLoaded, setSetsLoaded] = useState(false);
  const [setsError, setSetsError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [saved, setSaved] = useState<SavedRound | null>(null);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    let active = true;
    listConfidenceSetsAction()
      .catch(() => ({ ok: false as const, error: "Could not reach the server." }))
      .then((result) => {
        if (!active) return;
        if (result.ok) setSets(result.data);
        else setSetsError(result.error);
        setSetsLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [loadAttempt]);

  function retryLoadingSets() {
    setSetsError(null);
    setSetsLoaded(false);
    setLoadAttempt((attempt) => attempt + 1);
  }

  const noSets = setsLoaded && sets.length === 0 && !setsError;
  const ready = setsLoaded && log.loaded;
  // The next task comes from the sets and the history, and is only offered when no round is open.
  const next: NextStep | null = ready && !log.active ? nextStep(sets, log.entries) : null;
  const allTried = ready && !log.active && !next && sets.length > 0;

  async function startNext(step: NextStep) {
    setStarting(true);
    await log.startTask(step.task, step.set.form.focus);
    setStarting(false);
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      {/* Phones: title and "New" share a row, and the intro is dropped while a round is open. */}
      <div className="flex flex-wrap items-start justify-between gap-3 max-sm:grid max-sm:grid-cols-[1fr_auto] max-sm:items-center max-sm:gap-y-1">
        <div className="min-w-0 flex-1 basis-64 space-y-1 max-sm:contents">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Confidence Builder</h1>
          <p
            className={cn(
              "text-sm text-muted-foreground max-sm:order-last max-sm:col-span-2",
              log.active && "max-sm:hidden"
            )}
          >
            Confidence grows by doing. Try one small real-life task at a time and see how your rating changes.
          </p>
        </div>
        {noSets ? null : (
          <Link
            href="/communicate/confidence-builder/new"
            className={cn(buttonVariants({ variant: log.active ? "outline" : "default" }), "h-11 sm:h-9")}
          >
            <Plus />
            <span>
              New<span className="max-sm:sr-only"> task set</span>
            </span>
          </Link>
        )}
      </div>

      {log.active ? (
        <ActiveRoundCard key={log.active.startedAt} state={log} round={log.active} onSaved={setSaved} />
      ) : log.error ? (
        // While a round is open, its card shows the error next to the buttons, so it is not repeated here.
        <ErrorState message={log.error} />
      ) : null}

      {saved && !log.active ? (
        <div ref={revealOnPhone} role="status" className="flex scroll-mt-20 flex-col gap-2 rounded-xl border border-success/40 bg-success/10 p-4 text-sm">
          <p className="font-medium">Saved. You did it: {saved.title}</p>
          <p>
            Confidence {saved.before} → {saved.after} of 5.{" "}
            {saved.after > saved.before ? "That is real progress." : "Trying counts, even when the rating does not move yet."}
          </p>
          {next ? (
            <p className="text-muted-foreground">Your next step is right below.</p>
          ) : (
            <Link
              href="/communicate/confidence-builder/new"
              className={cn(buttonVariants({ variant: "outline" }), "h-11 w-fit max-sm:w-full sm:h-9")}
            >
              Get new tasks
              <ArrowRight />
            </Link>
          )}
        </div>
      ) : null}

      {next ? (
        <Card className="ring-primary/30">
          <CardHeader>
            <p className="text-xs font-medium text-muted-foreground">Your next step · {focusLabelOf(next.set.form.focus)}</p>
            <CardTitle className="text-lg break-words">{next.task.title}</CardTitle>
            {next.task.why !== "" ? <CardDescription>{next.task.why}</CardDescription> : null}
          </CardHeader>
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              You rate your confidence before and after. Starting only saves this round to your own progress.
            </p>
            <Button
              type="button"
              className="h-11 w-full shrink-0 sm:h-9 sm:w-auto"
              disabled={starting}
              onClick={() => void startNext(next)}
              aria-label={`Start this task: ${next.task.title}`}
            >
              {starting ? "Starting…" : "Start this task"}
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {allTried ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-6 text-center">
          <CircleCheck className="size-6 text-success" aria-hidden />
          <p className="font-medium">You have tried every task in your sets</p>
          <p className="text-sm text-muted-foreground">Get a new set when you are ready for the next area.</p>
          <Link href="/communicate/confidence-builder/new" className={cn(buttonVariants({ variant: "outline" }), "h-11 sm:h-9")}>
            <Plus />
            New task set
          </Link>
        </div>
      ) : null}

      {setsError ? <ErrorState message={`Your task sets could not be loaded. ${setsError}`} onRetry={retryLoadingSets} /> : null}

      <Tabs defaultValue="tasks">
        <TabsList className="h-12 max-sm:w-full max-sm:group-data-horizontal/tabs:h-[50px] sm:h-9">
          <TabsTrigger value="tasks" className="px-4">Task sets</TabsTrigger>
          <TabsTrigger value="history" className="px-4">
            History{log.entries.length > 0 ? ` (${log.entries.length})` : ""}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="tasks" className="mt-4 flex flex-col gap-4">
          {!setsLoaded ? <LoadingState label="Loading your task sets…" /> : null}

          {noSets ? (
            <div className="flex flex-col gap-4 rounded-xl border border-dashed p-5 sm:p-8">
              <div className="flex flex-col items-center gap-3 text-center">
                <HeartHandshake className="size-8 text-muted-foreground" aria-hidden />
                <p className="font-medium">How it works</p>
                <ol className="list-inside list-decimal space-y-1 text-left text-sm text-muted-foreground">
                  <li>Pick an area, such as speaking up, and get a few small tasks.</li>
                  <li>Start one, rate your confidence, then try it for real.</li>
                  <li>Rate again and watch your progress add up.</li>
                </ol>
              </div>
              <div className="flex flex-col gap-1 rounded-lg border bg-card p-4 text-left">
                <p className="text-xs font-medium text-muted-foreground">Example · {focusLabelOf("speak-up")}</p>
                <p className="font-medium">Ask one question in your next team meeting.</p>
                <p className="text-sm text-muted-foreground">
                  You rate how confident you feel, ask the question, then rate again. Even a 2 to 3 move counts.
                </p>
              </div>
              <Link href="/communicate/confidence-builder/new" className={cn(buttonVariants(), "h-11 w-full sm:h-9 sm:w-fit sm:self-center")}>
                <Plus />
                Get your first tasks
              </Link>
            </div>
          ) : null}

          <ul className="grid gap-3 md:grid-cols-2">
            {sets.map((set) => (
              <SetCard key={set.id} set={set} />
            ))}
          </ul>
        </TabsContent>

        <TabsContent value="history" className="mt-4 flex flex-col gap-4">
          {log.loaded ? (
            <HistoryPanel entries={log.entries} summary={log.summary} onEdit={log.editEntry} onDelete={log.deleteEntry} />
          ) : (
            <LoadingState label="Loading your history…" />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function SetCard({ set }: { set: ConfidenceSet }) {
  const tasks = set.result.tasks.length;
  const comfort = comfortOptions.find((option) => option.value === set.form.comfort)?.label ?? set.form.comfort;
  const updated = new Date(set.updatedAt).toLocaleDateString();
  const coming = set.form.situation.trim();

  return (
    <li>
      <Link
        href={`/communicate/confidence-builder/${set.id}`}
        className="block rounded-xl focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Card className="transition-colors hover:bg-muted">
          <CardHeader>
            <CardTitle className="flex items-center justify-between gap-2">
              {focusLabelOf(set.form.focus)}
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            </CardTitle>
            <CardDescription>
              {comfort} comfort · {tasks} task{tasks === 1 ? "" : "s"} · Updated {updated}
            </CardDescription>
          </CardHeader>
          {coming !== "" ? (
            <CardContent>
              <p className="truncate text-sm text-muted-foreground">Coming up: {coming}</p>
            </CardContent>
          ) : null}
        </Card>
      </Link>
    </li>
  );
}
