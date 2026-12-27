"use client";
// src/features/learning/pareto-topics/components/ParetoListsView.tsx
/** 80/20 Topics home: every saved topic list as a compact card. New list is in the header, or the empty state. */
import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ChevronRight, ListChecks, Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useMasterSubjects } from "@/features/master-subject/hooks/use-master-subjects";
import { cn } from "@/lib/utils";
import { loadParetoListsAction } from "../actions";
import { formSummary } from "../options";
import type { ParetoList } from "../types";

export function ParetoListsView({ initialLists }: { initialLists: ParetoList[] }) {
  const { activeId, loaded: subjectsLoaded } = useMasterSubjects();
  const [lists, setLists] = useState<ParetoList[]>(initialLists);
  const [loadError, setLoadError] = useState<string | null>(null);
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
  }, [activeId, subjectsLoaded]);

  if (noSubject) {
    return (
      <Card className="items-center gap-2 p-8 text-center">
        <p className="text-sm text-muted-foreground">Choose a master subject to see its topic lists.</p>
        <Link href="/learning" className={cn(buttonVariants({ variant: "outline" }), "mt-2 h-11 sm:h-11 md:h-8")}>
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

      {loadError ? (
        <p role="alert" className="text-sm text-destructive">
          {loadError}
        </p>
      ) : null}

      {lists.length === 0 ? (
        <Card className="items-center gap-2 p-8 text-center">
          <ListChecks className="size-8 text-muted-foreground" />
          <p className="font-semibold">No topic lists yet</p>
          <p className="text-sm text-muted-foreground">
            Find the few topics that cover most of the work in a field, such as &quot;Data analysis&quot; for an analyst job.
          </p>
          <Link href="/learn/pareto-topics/new" className={cn(buttonVariants(), "mt-2 h-11 sm:h-11 md:h-8")}>
            <Plus className="size-4" />
            Create your first list
          </Link>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {lists.map((list) => {
            const topics = list.result.topics.length;
            const kept = list.result.topics.filter((topic) => topic.kept).length;
            return (
              <Link
                key={list.id}
                href={`/learn/pareto-topics/${list.id}`}
                aria-label={`Open ${list.form.field}`}
                className="block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Card className="flex-row items-center gap-3 p-4 transition-colors hover:bg-muted/60">
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="truncate font-semibold max-md:line-clamp-2 max-md:whitespace-normal max-md:break-words">{list.form.field}</p>
                    <p className="truncate text-xs text-muted-foreground max-md:whitespace-normal max-md:break-words">
                      {formSummary(list.form)} · {topics} {topics === 1 ? "topic" : "topics"} · {kept} kept · Updated{" "}
                      {list.updatedAt.slice(0, 10)}
                    </p>
                  </div>
                  <ChevronRight className="size-5 text-muted-foreground" />
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
