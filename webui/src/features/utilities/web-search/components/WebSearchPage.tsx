// src/features/utilities/web-search/components/WebSearchPage.tsx
/**
 * Web Search tool page (keyless DuckDuckGo). Renders the persistent search
 * form with advanced filters on top and, below it, the result list styled
 * like a search engine: skeletons while the action is in flight, an active
 * filter summary, a "Load more" pager, and empty/error states.
 */
"use client";

import { useEffect, useRef } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { AlertTriangle, Copy, Globe, ListPlus, Loader2, RotateCcw, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { zodResolver } from "@/lib/zod-resolver";
import { SearchForm } from "./SearchForm";
import { SearchResultCard } from "./SearchResultCard";
import { useWebSearch } from "../hooks/useWebSearch";
import { resultsToMarkdown } from "../lib/to-markdown";
import {
  SearchFormSchema,
  engineLabel,
  hasAdvancedFilters,
  type SearchFormValues,
  type SearchRequest,
  type WebSearchResult,
} from "../types";

const EXAMPLES = ["next.js 16 caching", "how to brew cold brew", "EU AI Act timeline"];

/** Names the step and the query while the first page is loading, so the person knows what is running. */
function ResultSkeletons({ sent }: { sent: SearchRequest | null }) {
  return (
    <div className="space-y-3">
      <p role="status" className="break-words text-sm text-muted-foreground">
        {sent ? (
          <>
            Searching {engineLabel(sent.engine)} for “{sent.query}”…
          </>
        ) : (
          "Searching the web…"
        )}
      </p>
      {Array.from({ length: 4 }).map((_, index) => (
        <Card key={index} aria-hidden>
          <CardContent className="space-y-2 p-4">
            <div className="flex items-center gap-2">
              <Skeleton className="size-4 rounded-sm" />
              <Skeleton className="h-3 w-40" />
            </div>
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-2/3" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function EmptyState({ onExample }: { onExample: (query: string) => void }) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-3 py-12 text-center max-sm:py-6">
        <Globe className="size-8 text-primary" aria-hidden />
        <div>
          <h2 className="text-base font-semibold">Find the source yourself</h2>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">Type what you are looking for, or try one of these:</p>
        </div>
        <ul className="flex flex-wrap justify-center gap-2">
          {EXAMPLES.map((example) => (
            <li key={example}>
              <Button variant="outline" className="h-11 sm:h-8" onClick={() => onExample(example)}>
                {example}
              </Button>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function NoResults() {
  return (
    <Card>
      <CardContent role="status" className="flex flex-col items-center gap-3 py-12 text-center">
        <SearchX className="size-8 text-muted-foreground" aria-hidden />
        <div>
          <h2 className="text-base font-semibold">No results found</h2>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Try different words, or widen the region and time filters.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function SearchFailed({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4 sm:flex-row sm:items-center">
      <AlertTriangle className="size-5 shrink-0 text-destructive" aria-hidden />
      <p className="min-w-0 flex-1 text-sm text-destructive">{message}</p>
      <Button variant="outline" className="h-11 gap-2 sm:h-8" onClick={onRetry}>
        <RotateCcw className="size-4" aria-hidden /> Try again
      </Button>
    </div>
  );
}

async function copyResults(query: string, results: WebSearchResult[]) {
  try {
    await navigator.clipboard.writeText(resultsToMarkdown(query, results));
    toast.success("Links copied.");
  } catch {
    toast.error("Could not copy. Select the links and copy them by hand.");
  }
}

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the loading line names the engine and the query while the search runs; each result has its own Copy link action; the phone layout keeps the same single column with 44px targets from Button.
export function WebSearchPage() {
  const { results, shown, hasMore, isPending, error, submit, loadMore, retry, sent } = useWebSearch();
  const form = useForm<SearchFormValues>({
    resolver: zodResolver(SearchFormSchema),
    defaultValues: {
      query: "",
      engine: "duckduckgo",
      result_count: "10",
      region: "wt-wt",
      time_range: "any",
      safe_search: "-1",
    },
  });
  const engine = useWatch({ control: form.control, name: "engine" });

  // On a phone the form fills the screen, so bring a new search's results into view.
  const resultsRef = useRef<HTMLDivElement>(null);
  const searchingAnew = isPending && results.length === 0;
  useEffect(() => {
    if (!searchingAnew || !window.matchMedia("(max-width: 639px), (max-width: 1023px) and (max-height: 500px)").matches) return;
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    resultsRef.current?.scrollIntoView({ block: "start" });
  }, [searchingAnew]);

  function searchExample(query: string) {
    form.setValue("query", query);
    void form.handleSubmit(submit)();
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4">
      <header className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Web Search</h1>
        <p className="text-sm text-muted-foreground">
          Get direct links to real pages, to check a fact or find a source. No AI summary in between.
        </p>
      </header>

      <div className="z-40 bg-background/95 py-2 backdrop-blur sm:sticky sm:top-(--navbar-height) max-lg:[@media(max-height:500px)]:static">
        <Card className="py-0">
          <CardContent className="p-4">
            <SearchForm form={form} isPending={isPending} onSubmit={submit} />
          </CardContent>
        </Card>
      </div>

      <p className="text-xs text-muted-foreground">
        Your search text is sent to {engine === "searxng" ? "your SearXNG server" : engineLabel(engine)} to get results.
        This tool does not keep a history of your searches.
      </p>

      <div
        ref={resultsRef}
        className={shown || isPending ? "scroll-mt-[calc(var(--navbar-height)+0.5rem)] max-sm:min-h-dvh" : undefined}
      >
      {results.length > 0 && shown ? (
        <section className="space-y-3" aria-label="Search results">
          <div className="flex flex-wrap items-center justify-between gap-2 max-sm:flex-nowrap">
            <p role="status" className="min-w-0 break-words text-sm text-muted-foreground">
              {results.length} result{results.length === 1 ? "" : "s"} for “{shown.query}” via{" "}
              {engineLabel(shown.engine)}
              {hasAdvancedFilters(shown) && " · filtered"}
            </p>
            <Button variant="ghost" className="h-11 gap-2 max-sm:shrink-0 sm:h-8" onClick={() => void copyResults(shown.query, results)}>
              <Copy className="size-4" aria-hidden /> Copy links
            </Button>
          </div>
          <ol className="space-y-3">
            {results.map((item, index) => (
              <li key={item.url}>
                <SearchResultCard result={item} rank={index + 1} />
              </li>
            ))}
          </ol>
          {error !== null && !isPending && (
            <SearchFailed message={`${error} The results above are kept.`} onRetry={retry} />
          )}
          {isPending ? (
            <p role="status" className="flex items-center justify-center gap-2 pt-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> Loading more results…
            </p>
          ) : hasMore && error === null ? (
            <div className="flex justify-center pt-2">
              <Button variant="outline" onClick={loadMore} className="h-11 gap-2 md:h-8">
                <ListPlus className="size-4" aria-hidden /> Load more results
              </Button>
            </div>
          ) : null}
        </section>
      ) : isPending ? (
        <ResultSkeletons sent={sent} />
      ) : error !== null ? (
        <SearchFailed message={error} onRetry={retry} />
      ) : shown ? (
        <NoResults />
      ) : (
        <EmptyState onExample={searchExample} />
      )}
      </div>
    </div>
  );
}
