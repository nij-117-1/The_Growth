"use client";

/**
 * Search box for the Learning tools hub. Filters tools by name and description on the client.
 * Groups with no matches are dropped, so their headings disappear. With an empty search the
 * full grouped directory is shown unchanged.
 *
 * The tool list is imported here rather than passed in as a prop: each tool carries a Lucide
 * icon component, which cannot be serialised across the server-to-client boundary.
 */
import { useId, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ToolsDirectory } from "@/features/learning/components/ToolsDirectory";
import { learningSections } from "@/features/learning/lib/learning-sections";
import type { LearningTool } from "@/features/learning/lib/learning-tools";
import type { ToolSection } from "@/features/learning/lib/tool-section";

function matchesAllTerms(tool: LearningTool, terms: string[]): boolean {
  const haystack = `${tool.title} ${tool.description}`.toLowerCase();
  return terms.every((term) => haystack.includes(term));
}

export function ToolsSearchDirectory() {
  const [query, setQuery] = useState("");
  const inputId = useId();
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

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <label htmlFor={inputId} className="text-sm font-medium">
          Search tools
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
            placeholder="Search by name or description"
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
        <p role="status" className="text-sm text-muted-foreground">
          {searching ? `${matchCount} matching ${matchCount === 1 ? "tool" : "tools"}` : ""}
        </p>
      </div>

      {matchCount === 0 ? (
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
        <ToolsDirectory sections={sections} />
      )}
    </div>
  );
}
