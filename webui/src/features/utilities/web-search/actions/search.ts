// src/features/utilities/web-search/actions/search.ts
/**
 * Server Action for the Web Search tool. Validates the request, routes it to
 * the selected provider (keyless DuckDuckGo or self-hosted SearXNG), and
 * returns a Zod-validated response with title/url/snippet results plus
 * pagination state. Page 1 is a fresh search; pages ≥ 2 continue a previous
 * search via page/offset (and the DDG vqd token when applicable).
 */
"use server";

import {
  SearchRequestSchema,
  WebSearchResponseSchema,
  type SearchOutcome,
  type SearchRequest,
  type WebSearchResponse,
} from "../types";
import { searchDuckDuckGo, type SearchProviderPage } from "../lib/duckduckgo";
import { searchSearxNg } from "../lib/searxng";
import { SearchError } from "../lib/search-error";

const PROVIDERS: Record<
  SearchRequest["engine"],
  (request: SearchRequest, limit: number) => Promise<SearchProviderPage>
> = {
  duckduckgo: searchDuckDuckGo,
  searxng: searchSearxNg,
};

export async function searchWebAction(input: SearchRequest): Promise<SearchOutcome> {
  const parsed = SearchRequestSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues.map((issue) => issue.message).join(", ") };
  }

  const request: SearchRequest = parsed.data;
  try {
    const page = await PROVIDERS[request.engine](request, Number(request.result_count));
    const response: WebSearchResponse = {
      query: request.query,
      engine: request.engine,
      page: request.page,
      results: page.results,
      nextStart: page.nextStart,
      vqd: page.vqd,
      fetchedAt: new Date().toISOString(),
    };
    return { ok: true, data: WebSearchResponseSchema.parse(response) };
  } catch (error) {
    if (error instanceof SearchError) return { ok: false, error: error.message };
    console.error("Web search failed", error);
    return { ok: false, error: "The search could not be completed. Try again." };
  }
}
