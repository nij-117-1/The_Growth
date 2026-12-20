"use client";
// Confidence Builder home: saved task sets and the round in progress on the Tasks tab, and the practice History.
// Ported from the RN practice/confidence-builder index screen.

import { useEffect, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { HeartHandshake, ListChecks, Plus, RotateCcw, TrendingUp } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { listConfidenceSetsAction } from "../actions";
import { ActiveRoundCard } from "./ActiveRound";
import { HistoryPanel } from "./HistoryPanel";
import { useConfidenceLog } from "../hooks/useConfidenceLog";
import { focusLabelOf, comfortOptions } from "../options";
import type { ConfidenceSet } from "../types";

export function ConfidenceBuilderPage() {
  const log = useConfidenceLog();
  const [sets, setSets] = useState<ConfidenceSet[]>([]);
  const [setsLoaded, setSetsLoaded] = useState(false);
  const [setsError, setSetsError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    listConfidenceSetsAction().then((result) => {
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

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Confidence Builder</h1>
          <p className="text-sm text-muted-foreground">
            Take small, real-world steps to feel more confident. Rate your confidence before and after each task and watch it grow.
          </p>
        </div>
        <Link href="/practice/confidence-builder/new" className={cn(buttonVariants(), "h-11 sm:h-9")}>
          <Plus />
          New task set
        </Link>
      </div>

      <Tabs defaultValue="tasks">
        <TabsList className="h-12 sm:h-9">
          <TabsTrigger value="tasks">Task sets</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="tasks" className="mt-4 flex flex-col gap-4">
          {/* While a round is open, its card shows the error next to the buttons, so it is not repeated here. */}
          {log.error && !log.active ? (
            <p role="alert" className="text-sm text-destructive">
              {log.error}
            </p>
          ) : null}
          {setsError ? (
            <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-destructive">
              <span>Your task sets could not be loaded. {setsError}</span>
              <Button type="button" variant="outline" className="h-11 sm:h-9" onClick={retryLoadingSets}>
                <RotateCcw />
                Try again
              </Button>
            </div>
          ) : null}

          {log.active ? <ActiveRoundCard state={log} round={log.active} /> : null}

          {!setsLoaded ? <p className="text-sm text-muted-foreground">Loading your task sets…</p> : null}

          {setsLoaded && sets.length === 0 && !setsError ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-8 text-center">
              <HeartHandshake className="size-8 text-muted-foreground" />
              <p className="font-medium">No task sets yet</p>
              <p className="text-sm text-muted-foreground">Choose an area to feel more confident in, and get small tasks to try.</p>
              <Link href="/practice/confidence-builder/new" className={cn(buttonVariants({ variant: "outline" }), "h-11 sm:h-9")}>
                <ListChecks />
                New task set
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
          {log.error ? (
            <p role="alert" className="text-sm text-destructive">
              {log.error}
            </p>
          ) : null}
          {log.loaded ? (
            <HistoryPanel entries={log.entries} summary={log.summary} onEdit={log.editEntry} onDelete={log.deleteEntry} />
          ) : (
            <p className="text-sm text-muted-foreground">Loading your history…</p>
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
        href={`/practice/confidence-builder/${set.id}`}
        className="block rounded-xl focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Card className="transition-colors hover:bg-muted">
          <CardHeader>
            <CardTitle className="flex items-center justify-between gap-2">
              {focusLabelOf(set.form.focus)}
              <TrendingUp className="size-4 text-muted-foreground" />
            </CardTitle>
            <CardDescription>
              Comfort {comfort} · {tasks} task{tasks === 1 ? "" : "s"} · Updated {updated}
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
