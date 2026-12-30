// src/features/utilities/web-search/hooks/useWebSearch.ts
/**
 * Search state for the Web Search tool. Wraps the search Server Action with
 * useToolRequest for pending/error UX, accumulates results across "Load
 * more" pages (de-duplicated by URL), and keeps the engine, filters, and
 * pagination state from the latest page.
 */
"use client";

import { useCallback, useState } from "react";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { searchWebAction } from "../actions/search";
import type { SearchFormValues, SearchRequest, WebSearchResponse, WebSearchResult } from "../types";

/** The latest page loaded, with the request that produced it. */
interface SearchMeta {
  input: SearchRequest;
  nextStart: number | null;
  vqd?: string;
}

/** Turns a failed outcome back into an Error on the client, where its message is kept. */
async function runSearch(input: SearchRequest): Promise<WebSearchResponse> {
  const outcome = await searchWebAction(input).catch(() => {
    throw new Error("Could not reach the app server. Check your connection and try again.");
  });
  if (!outcome.ok) throw new Error(outcome.error);
  return outcome.data;
}

export function useWebSearch() {
  /** Accumulated results across loaded pages, in order. */
  const [results, setResults] = useState<WebSearchResult[]>([]);
  const [meta, setMeta] = useState<SearchMeta | null>(null);
  /** The last request sent, so a failed one can be retried. */
  const [attempt, setAttempt] = useState<SearchRequest | null>(null);

  const onSuccess = useCallback((response: WebSearchResponse, input: SearchRequest) => {
    setResults((prev) => {
      if (response.page === 1) return response.results;
      const seen = new Set(prev.map((item) => item.url));
      return [...prev, ...response.results.filter((item) => !seen.has(item.url))];
    });
    setMeta({ input, nextStart: response.nextStart, vqd: response.vqd });
  }, []);

  const request = useToolRequest<SearchRequest, WebSearchResponse>({ run: runSearch, onSuccess });
  const { execute } = request;

  const send = useCallback(
    (input: SearchRequest) => {
      setAttempt(input);
      execute(input);
    },
    [execute]
  );

  /** Runs a fresh search (resets any accumulated results). */
  const submit = useCallback(
    (values: SearchFormValues) => {
      setResults([]);
      setMeta(null);
      send({ ...values, page: 1 });
    },
    [send]
  );

  /** Continues the current search with the next page of the same engine. */
  const loadMore = useCallback(() => {
    if (!meta || meta.nextStart === null) return;
    send({ ...meta.input, page: meta.input.page + 1, vqd: meta.vqd });
  }, [meta, send]);

  const retry = useCallback(() => {
    if (attempt) execute(attempt);
  }, [attempt, execute]);

  return {
    results,
    /** The request behind the results on screen. */
    shown: meta?.input ?? null,
    /** The request in flight, or the last one sent (used to name the search while it runs). */
    sent: attempt,
    hasMore: meta !== null && meta.nextStart !== null,
    isPending: request.isPending,
    error: request.error,
    submit,
    loadMore,
    retry,
  };
}
