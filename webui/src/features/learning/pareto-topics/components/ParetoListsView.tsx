"use client";
// src/features/learning/pareto-topics/components/ParetoListsView.tsx
// Adopted design (design-lab, 2026-12-30). Differs on purpose: each list card shows its progress (a bar of
// kept topics and the share of work they cover), so the lists read as work in progress, not as
// a plain menu; the empty state gives a worked example; a load error can be retried in place.
/** 80/20 Topics home: every saved topic list as a compact card. New list is in the header, or the empty state. */
import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ChevronRight, ListChecks, Plus } from "lucide-react";
import { ErrorState, EmptyState } from "@/features/common/components/states";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useMasterSubjects } from "@/features/master-subject/hooks/use-master-subjects";
import { cn } from "@/lib/utils";
import { loadParetoListsAction } from "../actions";
import { coverageOf } from "../lib/coverage";
import { keptCount } from "../lib/kept";
import { formSummary } from "../options";
import type { ParetoList } from "../types";
import { CoverageBar } from "./CoverageBar";

export function ParetoListsView({ initialLists }: { initialLists: ParetoList[] }) {
  const { activeId, loaded: subjectsLoaded } = useMasterSubjects();
  const [lists, setLists] = useState<ParetoList[]>(initialLists);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const noSubject = subjectsLoaded && activeId === null;

  useEffect(() => {
    if (!subjectsLoaded) return;
    let active = true;
    void loadParetoListsAction().then((result) => {
      if (!active) return;
      if (result.ok) {
        setLists(result.data);
        setLoadError(null);
      } else {
        setLoadError(result.error);
        toast.error(result.error);
      }
    });
    return () => {
      active = false;
    };
  }, [activeId, subjectsLoaded, attempt]);

  function retry() {
    setLoadError(null);
    setAttempt((count) => count + 1);
  }

  if (noSubject) {
    return (
      <Card className="items-center gap-2 p-8 text-center">
        <p className="text-sm text-muted-foreground">Choose a master subject to see its topic lists.</p>
        <Link href="/learn" className={cn(buttonVariants({ variant: "outline" }), "mt-2 h-11 sm:h-11 md:h-8")}>
          Go to Learning
        </Link>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Link href="/learn/pareto-topics/new" className={cn(buttonVariants(), "h-11 max-md:w-full sm:h-11 md:h-8")}>
          <Plus className="size-4" />
          New topic list
        </Link>
      </div>

      {loadError ? <ErrorState message={loadError} onRetry={retry} /> : null}

      {lists.length === 0 && !loadError ? (
        <EmptyState
          icon={ListChecks}
          title="No topic lists yet"
          action={
            <Link href="/learn/pareto-topics/new" className={cn(buttonVariants(), "h-11 sm:h-11 md:h-8")}>
              <Plus className="size-4" />
              Create your first list
            </Link>
          }
        >
          <p>
            Try <span className="font-medium text-foreground">Data analysis</span> with the goal &quot;Get a first job as an analyst&quot;. You get
            the handful of topics, such as SQL, spreadsheets and charts, that cover most of the work.
          </p>
        </EmptyState>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {lists.map((list) => (
            <ListCard key={list.id} list={list} />
          ))}
        </div>
      )}
    </div>
  );
}

function ListCard({ list }: { list: ParetoList }) {
  const topics = list.result.topics.length;
  const kept = keptCount(list.result.topics);
  const keptShare = coverageOf(list.result.topics.filter((topic) => topic.kept));

  return (
    <Link
      href={`/learn/pareto-topics/${list.id}`}
      aria-label={`Open ${list.form.field}`}
      className="block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Card className="h-full gap-3 p-4 transition-colors hover:bg-muted/60">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <p className="break-words font-semibold">{list.form.field}</p>
            <p className="break-words text-xs text-muted-foreground">{formSummary(list.form)}</p>
          </div>
          <ChevronRight className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
        </div>
        <CoverageBar topics={list.result.topics} />
        <p className="text-xs text-muted-foreground">
          {kept} of {topics} {topics === 1 ? "topic" : "topics"} kept
          {keptShare !== null ? ` · about ${keptShare}% of the work` : ""} · Updated {list.updatedAt.slice(0, 10)}
        </p>
      </Card>
    </Link>
  );
}
