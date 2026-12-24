// src/features/learning/sessions-hub/components/SessionsHub.tsx
/**
 * The Sessions hub. The learner picks a feature (or All), can start something new in it, and sees
 * every saved session from the three features in one newest-first list. Opening a row goes to that
 * feature's own page, which keeps its own workspace.
 */
"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { HUB_TOOLS, HUB_TOOL_LABEL, type HubItem, type HubToolId } from "../types";

type Filter = HubToolId | "all";

interface SessionsHubProps {
  items: HubItem[];
  failed: HubToolId[];
}

export function SessionsHub({ items, failed }: SessionsHubProps) {
  const [filter, setFilter] = useState<Filter>("all");

  const counts = useMemo(() => {
    const result = Object.fromEntries(HUB_TOOLS.map((tool) => [tool.id, 0])) as Record<HubToolId, number>;
    for (const item of items) result[item.tool] += 1;
    return result;
  }, [items]);

  const shown = filter === "all" ? items : items.filter((item) => item.tool === filter);
  const starts = filter === "all" ? HUB_TOOLS : HUB_TOOLS.filter((tool) => tool.id === filter);

  return (
    <div className="mx-auto w-full max-w-3xl space-y-8">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">My Sessions</h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Skill trees, How to Be 1% paths, courses, and explainer conversations, in one place. Pick a feature to start
          something new, or open any saved session.
        </p>
      </header>

      {failed.length > 0 && (
        <p role="alert" className="rounded-md bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-400">
          Could not load {failed.map((id) => HUB_TOOL_LABEL[id]).join(", ")} right now. Other sessions are shown.
        </p>
      )}

      <section aria-labelledby="sh-feature" className="space-y-3">
        <h2 id="sh-feature" className="text-lg font-semibold">
          Choose a feature
        </h2>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Choose a feature">
          <FilterButton active={filter === "all"} onClick={() => setFilter("all")} label="All" count={items.length} />
          {HUB_TOOLS.map((tool) => (
            <FilterButton
              key={tool.id}
              active={filter === tool.id}
              onClick={() => setFilter(tool.id)}
              label={tool.label}
              count={counts[tool.id]}
            />
          ))}
        </div>

        <Card>
          <CardContent className="space-y-3 pt-6">
            {starts.map((tool) => (
              <div key={tool.id} className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <p className="font-medium">{tool.label}</p>
                  <p className="text-sm text-muted-foreground">{tool.description}</p>
                </div>
                <Button asChild className="min-h-11">
                  <Link href={tool.newHref}>
                    <Plus aria-hidden />
                    {tool.newLabel}
                  </Link>
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>

      <section aria-labelledby="sh-saved" className="space-y-3">
        <h2 id="sh-saved" className="text-lg font-semibold">
          {filter === "all" ? "All saved sessions" : `Saved in ${HUB_TOOL_LABEL[filter]}`}
        </h2>
        {shown.length === 0 ? (
          <p className="text-sm text-muted-foreground">No saved sessions yet. Start one above.</p>
        ) : (
          <ul className="space-y-2">
            {shown.map((item) => (
              <li key={item.key}>
                <Link
                  href={item.href}
                  className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{item.title}</span>
                    <span className="block text-xs text-muted-foreground">
                      {item.detail} · Updated{" "}
                      <time dateTime={item.updatedAt} suppressHydrationWarning>
                        {new Date(item.updatedAt).toLocaleString()}
                      </time>
                    </span>
                  </span>
                  {filter === "all" && (
                    <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium">
                      {HUB_TOOL_LABEL[item.tool]}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function FilterButton({
  active,
  onClick,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "flex min-h-11 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        active ? "border-primary bg-primary/10 text-foreground" : "border-border bg-card hover:bg-muted"
      )}
    >
      <span className="min-w-0 truncate">{label}</span>
      <span className="shrink-0 text-xs text-muted-foreground">{count}</span>
    </button>
  );
}
