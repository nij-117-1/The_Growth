// src/features/learning/resource-suggestor/lib/web-context.ts
/**
 * Server-only web search for the Resource Suggestor. Runs each planned query
 * through the shared self-hosted SearXNG instance and returns deduped hits.
 * Only titles, URLs and snippets are used; no page is fetched.
 */
import "server-only";
import type { SearchRequest } from "@/features/utilities/web-search/types";
import { searchSearxNg } from "@/features/utilities/web-search/lib/searxng";
import { dedupeCandidates, type SourceCandidate } from "./sources";

const MAX_CANDIDATES = 12;
const HITS_PER_QUERY = 10;
/** Stop starting new searches after this much time, so the whole run stays bounded. */
const SEARCH_BUDGET_MS = 25_000;

/** Runs the queries one after another and returns the candidates. */
export async function searchCandidates(queries: readonly string[]): Promise<SourceCandidate[]> {
  const started = Date.now();
  const hits: SourceCandidate[] = [];

  for (const query of queries) {
    if (Date.now() - started > SEARCH_BUDGET_MS) break;
    const request: SearchRequest = {
      query,
      engine: "searxng",
      result_count: "10",
      region: "wt-wt",
      time_range: "any",
      safe_search: "-1",
      page: 1,
    };
    try {
      const page = await searchSearxNg(request, HITS_PER_QUERY);
      for (const result of page.results) {
        hits.push({ title: result.title, url: result.url, host: result.host, snippet: result.snippet, query });
      }
    } catch (error) {
      // One failed query should not sink the others. Log the reason so an unreachable SearXNG is visible.
      console.warn(
        `[resource-suggestor] searxng search failed for "${query}": ${error instanceof Error ? error.message : "unknown error"}`,
      );
    }
    if (dedupeCandidates(hits, MAX_CANDIDATES).length >= MAX_CANDIDATES) break;
  }

  return dedupeCandidates(hits, MAX_CANDIDATES);
}
