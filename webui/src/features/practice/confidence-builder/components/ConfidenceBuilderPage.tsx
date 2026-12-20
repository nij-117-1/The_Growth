"use client";
// Confidence Builder home: saved task sets and the round in progress on the Tasks tab, and the practice History.
// Ported from the RN practice/confidence-builder index screen.

import { useEffect, useState } from "react";
import Link from "next/link";
import { HeartHandshake, ListChecks, Plus, TrendingUp } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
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
  }, []);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Confidence Builder</h1>
          <p className="text-sm text-muted-foreground">
            Take small, real-world steps to feel more confident. Rate your confidence before and after each task and watch it grow.
          </p>
        </div>
        <Link href="/practice/confidence-builder/new" className={buttonVariants()}>
          <Plus />
          New task set
        </Link>
      </div>

      <Tabs defaultValue="tasks">
        <TabsList>
          <TabsTrigger value="tasks">Task sets</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="tasks" className="mt-4 flex flex-col gap-4">
          {log.error ? (
            <p role="alert" className="text-sm text-destructive">
              {log.error}
            </p>
          ) : null}
          {setsError ? (
            <p role="alert" className="text-sm text-destructive">
              {setsError}
            </p>
          ) : null}

          {log.active ? <ActiveRoundCard state={log} round={log.active} /> : null}

          {!setsLoaded ? <p className="text-sm text-muted-foreground">Loading your task sets…</p> : null}

          {setsLoaded && sets.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-8 text-center">
              <HeartHandshake className="size-8 text-muted-foreground" />
              <p className="font-medium">No task sets yet</p>
              <p className="text-sm text-muted-foreground">Choose an area to feel more confident in, and get small tasks to try.</p>
              <Link href="/practice/confidence-builder/new" className={buttonVariants({ variant: "outline" })}>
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
      <Link href={`/practice/confidence-builder/${set.id}`} aria-label={`Open ${focusLabelOf(set.form.focus)} tasks`} className="block">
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
