// src/features/learning/sessions-hub/components/SessionsHub.tsx
// Adopted design (design-lab, 2026-12-30). Differs on purpose: the most recent session is a
// "Pick up" card with one Continue button above the list; "Start something new" is a compact
// list on desktop so it no longer weighs as much as the saved sessions; filter chips wrap on
// phones instead of scrolling sideways; the empty state gives a real example.
/**
 * The Sessions hub: resume first. Every saved session is one newest-first list that can be searched
 * and filtered by feature; starting something new sits beside it. Opening a row goes to that
 * feature's own page, which keeps its own workspace.
 */
"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { ArrowRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { HUB_TOOLS, HUB_TOOL_LABEL, type HubItem, type HubToolId } from "../types";

type Filter = HubToolId | "all";

const PAGE_SIZE = 20;
const noSubscribe = () => () => {};

interface SessionsHubProps {
  items: HubItem[];
  failed: HubToolId[];
}

export function SessionsHub({ items, failed }: SessionsHubProps) {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE_SIZE);
  // Dates are formatted in the browser only, so they show the reader's own time zone and locale.
  const inBrowser = useSyncExternalStore(noSubscribe, () => true, () => false);

  const counts = useMemo(() => {
    const result = Object.fromEntries(HUB_TOOLS.map((tool) => [tool.id, 0])) as Record<HubToolId, number>;
    for (const item of items) result[item.tool] += 1;
    return result;
  }, [items]);

  const needle = query.trim().toLowerCase();
  const matches = items.filter(
    (item) => (filter === "all" || item.tool === filter) && item.title.toLowerCase().includes(needle),
  );
  const shown = matches.slice(0, limit);
  // The collector sorts newest first, so the first item is the one to pick up.
  const latest = items[0] ?? null;

  function choose(next: Filter) {
    setFilter(next);
    setLimit(PAGE_SIZE);
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 max-md:space-y-4">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">My Sessions</h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Your skill trees, How to Be 1% paths, and courses, newest first.
        </p>
        <Button asChild variant="outline" className="min-h-11 max-md:hidden lg:hidden">
          <a href="#sh-new">
            <Plus aria-hidden />
            Start something new
          </a>
        </Button>
      </header>

      {failed.length > 0 && (
        <p role="alert" className="rounded-md bg-warning/10 p-3 text-sm text-warning">
          Could not load {failed.map((id) => HUB_TOOL_LABEL[id]).join(", ")} right now. Other sessions are shown.
          Reload the page to try again.
        </p>
      )}

      {latest && (
        <section
          aria-labelledby="sh-resume"
          className="flex flex-col gap-3 rounded-xl border border-primary/40 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
        >
          <div className="min-w-0 space-y-1">
            <h2 id="sh-resume" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Pick up where you left off
            </h2>
            <p className="line-clamp-2 break-words text-lg font-semibold">{latest.title}</p>
            <p className="text-sm text-muted-foreground">
              {HUB_TOOL_LABEL[latest.tool]} · {latest.detail}
              <UpdatedAt iso={latest.updatedAt} show={inBrowser} />
            </p>
          </div>
          <Button asChild className="min-h-11 w-full shrink-0 gap-2 sm:w-auto">
            <Link href={latest.href}>
              Continue
              <ArrowRight aria-hidden />
            </Link>
          </Button>
        </section>
      )}

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section aria-labelledby="sh-saved" className="min-w-0 space-y-3">
          <h2 id="sh-saved" className="text-lg font-semibold max-md:sr-only">
            Saved sessions
          </h2>

          {items.length === 0 ? (
            <div className="space-y-2 rounded-lg border border-dashed border-border p-5">
              <p className="text-sm font-medium">Nothing saved yet.</p>
              <p className="text-sm text-muted-foreground">
                Start a skill tree, a course, or a conversation and it will appear here. For example, a skill tree
                called &ldquo;Playing the ukulele&rdquo; keeps its levels and your progress.
              </p>
              <Button asChild variant="outline" className="mt-2 min-h-11">
                <Link href={HUB_TOOLS[0].newHref}>{HUB_TOOLS[0].newLabel}</Link>
              </Button>
            </div>
          ) : (
            <>
              <Input
                type="search"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setLimit(PAGE_SIZE);
                }}
                aria-label="Search saved sessions by title"
                placeholder="Search by title"
                autoComplete="off"
                enterKeyHint="search"
                className="h-11 md:h-10"
              />
              <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by feature">
                <FilterButton active={filter === "all"} onClick={() => choose("all")} label="All" count={items.length} />
                {HUB_TOOLS.filter((tool) => counts[tool.id] > 0).map((tool) => (
                  <FilterButton
                    key={tool.id}
                    active={filter === tool.id}
                    onClick={() => choose(tool.id)}
                    label={tool.label}
                    count={counts[tool.id]}
                  />
                ))}
              </div>
              <p role="status" className="sr-only">
                {matches.length} {matches.length === 1 ? "session" : "sessions"} shown
              </p>

              {matches.length === 0 ? (
                <p className="text-sm text-muted-foreground">No session title matches. Try a shorter word.</p>
              ) : (
                <ul className="space-y-2">
                  {shown.map((item) => (
                    <li key={item.key}>
                      <Link
                        href={item.href}
                        className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <span className="min-w-0">
                          <span className="line-clamp-2 break-words font-medium">{item.title}</span>
                          <span className="block text-xs text-muted-foreground">
                            {filter === "all" && <span className="md:hidden">{HUB_TOOL_LABEL[item.tool]} · </span>}
                            {item.detail}
                            <UpdatedAt iso={item.updatedAt} show={inBrowser} />
                          </span>
                        </span>
                        {filter === "all" && (
                          <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium max-md:hidden">
                            {HUB_TOOL_LABEL[item.tool]}
                          </span>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              {matches.length > shown.length && (
                <Button type="button" variant="outline" className="min-h-11" onClick={() => setLimit(limit + PAGE_SIZE)}>
                  Show more ({matches.length - shown.length})
                </Button>
              )}
            </>
          )}
        </section>

        <section id="sh-new" aria-labelledby="sh-new-title" className="scroll-mt-24 space-y-3 max-md:hidden">
          <h2 id="sh-new-title" className="text-lg font-semibold">
            Start something new
          </h2>
          <NewToolList />
        </section>
      </div>

      {/* Phones: starting something new is one thumb tap away, and does not lengthen the page. */}
      <Sheet>
        <SheetTrigger asChild>
          <Button className="sticky bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-10 h-12 w-full gap-2 text-base shadow-lg md:hidden">
            <Plus aria-hidden />
            Start something new
          </Button>
        </SheetTrigger>
        <SheetContent side="bottom" className="max-h-[85dvh] gap-0 [&>[data-slot=sheet-close]]:size-11">
          <SheetHeader className="pr-14">
            <SheetTitle>Start something new</SheetTitle>
            <SheetDescription>Choose what to begin.</SheetDescription>
          </SheetHeader>
          <div className="min-h-0 overflow-y-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <NewToolList />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

/** " · Updated <date>" once the browser has mounted; nothing on the server, so markup matches. */
function UpdatedAt({ iso, show }: { iso: string; show: boolean }) {
  if (!show) return null;
  return (
    <>
      {" · Updated "}
      <time dateTime={iso}>
        {new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
      </time>
    </>
  );
}

function NewToolList() {
  return (
    <ul className="space-y-2">
      {HUB_TOOLS.map((tool) => (
        <li key={tool.id}>
          <Link
            href={tool.newHref}
            className="flex min-h-11 items-start gap-3 rounded-xl border border-border bg-card px-3 py-2.5 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Plus aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <span className="min-w-0">
              <span className="block text-sm font-medium">{tool.label}</span>
              <span className="line-clamp-2 block text-xs text-muted-foreground">{tool.description}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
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
        "flex min-h-11 items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        active ? "border-primary bg-primary/10 text-foreground" : "border-border bg-card hover:bg-muted",
      )}
    >
      <span>{label}</span>
      <span className="text-xs text-muted-foreground">{count}</span>
    </button>
  );
}
