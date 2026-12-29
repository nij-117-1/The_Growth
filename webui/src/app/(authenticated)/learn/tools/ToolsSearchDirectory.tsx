"use client";

/**
 * Finder for the Learning tools hub. Pick a goal to see the few tools that serve it, or search by
 * name, description, or everyday words (see tool-goals.ts). With neither, the full grouped
 * directory is shown.
 *
 * The tool list is imported here rather than passed in as a prop: each tool carries a Lucide
 * icon component, which cannot be serialised across the server-to-client boundary.
 */
import { useId, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ToolsDirectory } from "@/features/learning/components/ToolsDirectory";
import { learningSections } from "@/features/learning/lib/learning-sections";
import type { LearningTool } from "@/features/learning/lib/learning-tools";
import type { ToolSection } from "@/features/learning/lib/tool-section";
import { TOOL_GOALS, TOOL_KEYWORDS } from "@/features/learning/lib/tool-goals";
import { tutorChatTools } from "@/features/learning/lib/tutor-chat-tools";
import { cn } from "@/lib/utils";

const allTools = learningSections.flatMap((section) => section.tools);

function matchesAllTerms(tool: LearningTool, terms: string[]): boolean {
  const haystack = `${tool.title} ${tool.description} ${TOOL_KEYWORDS[tool.href] ?? ""}`.toLowerCase();
  return terms.every((term) => haystack.includes(term));
}

export function ToolsSearchDirectory() {
  const [query, setQuery] = useState("");
  const [goalId, setGoalId] = useState<string | null>(null);
  const inputId = useId();
  const goalsId = useId();
  const trimmed = query.trim();

  const terms = useMemo(
    () => trimmed.toLowerCase().split(/\s+/).filter(Boolean),
    [trimmed]
  );

  const sections = useMemo<ToolSection[]>(() => {
    if (terms.length === 0) return learningSections;
    return learningSections
      .map((section) => ({
        ...section,
        tools: section.tools.filter((tool) => matchesAllTerms(tool, terms)),
      }))
      .filter((section) => section.tools.length > 0);
  }, [terms]);

  const matchCount = sections.reduce((total, section) => total + section.tools.length, 0);
  const searching = terms.length > 0;
  // Typing wins over a chosen goal, so search always covers every tool.
  const goal = searching ? undefined : TOOL_GOALS.find((entry) => entry.id === goalId);
  const picks = (goal?.picks ?? []).flatMap((pick) => {
    const tool = [...allTools, ...tutorChatTools].find((entry) => entry.href === pick.href);
    return tool ? [{ tool, why: pick.why }] : [];
  });

  return (
    <div className="space-y-6 max-md:flex max-md:flex-col">
      <section aria-labelledby={goalsId} className="space-y-3">
        <h2 id={goalsId} className="text-lg font-semibold">
          What do you want to do?
        </h2>
        <div className="flex flex-wrap gap-2 max-md:-mx-4 max-md:flex-nowrap max-md:overflow-x-auto max-md:px-4 max-md:py-1">
          {TOOL_GOALS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              aria-pressed={goal?.id === entry.id}
              onClick={() => {
                setQuery("");
                setGoalId(goal?.id === entry.id ? null : entry.id);
              }}
              className={cn(
                "min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-9",
                goal?.id === entry.id ? "border-primary bg-primary/10" : "border-border bg-card hover:bg-muted"
              )}
            >
              {entry.label}
            </button>
          ))}
        </div>
      </section>

      <div className="space-y-2 max-md:sticky max-md:top-(--navbar-height) max-md:z-30 max-md:order-first max-md:-mx-4 max-md:bg-background max-md:px-4 max-md:py-2">
        <label htmlFor={inputId} className="text-sm font-medium max-md:sr-only">
          Or search tools
        </label>
        <div className="relative max-w-xl">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id={inputId}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="For example: flashcards, summary, news"
            autoComplete="off"
            enterKeyHint="search"
            className="h-11 pl-9 pr-11 [&::-webkit-search-cancel-button]:appearance-none md:h-10"
          />
          {searching && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQuery("")}
              className="absolute right-0 top-1/2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:size-8 md:right-1"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          )}
        </div>
        <p role="status" className="text-sm text-muted-foreground max-md:empty:sr-only">
          {searching
            ? `${matchCount} matching ${matchCount === 1 ? "tool" : "tools"}`
            : goal
              ? `${picks.length} ${picks.length === 1 ? "tool" : "tools"} for “${goal.label}”, best first`
              : ""}
        </p>
      </div>

      {goal ? (
        <div className="space-y-3">
          <ol className="max-w-3xl space-y-2">
            {picks.map(({ tool, why }, index) => (
              <li key={tool.id}>
                <Link
                  href={tool.href}
                  className={cn(
                    "group flex min-h-11 items-center gap-4 rounded-xl border bg-card p-4 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    index === 0 ? "border-primary/50" : "border-border"
                  )}
                >
                  <tool.icon aria-hidden className="h-5 w-5 shrink-0 text-primary" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{tool.title}</span>
                    <span className="block text-sm text-muted-foreground">{why}</span>
                  </span>
                  <ArrowRight aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ol>
          <Button type="button" variant="ghost" onClick={() => setGoalId(null)} className="min-h-11 md:min-h-8">
            Show all tools
          </Button>
        </div>
      ) : matchCount === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-6 text-center">
          <p className="font-medium">No tools match &ldquo;{trimmed}&rdquo;</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try a shorter word, or clear the search to see every tool.
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => setQuery("")}
            className="mt-4 min-h-11 md:min-h-8"
          >
            Clear search
          </Button>
        </div>
      ) : (
        <ToolsDirectory sections={sections} compactOnPhone />
      )}
    </div>
  );
}
