// src/features/learning/trends/lib/news-search.ts
/**
 * Server-only news search for Trends. Asks the shared SearXNG instance for its news
 * category, limited to the time window the user chose. The base URL comes from
 * SEARXNG_API_URL (see deploy/searxng/README.md).
 */
import "server-only";
import type { TimeWindow } from "../types";
import { parseNewsPayload, type NewsHit } from "./parse-news";

const REQUEST_TIMEOUT_MS = 20_000;
const MAX_HITS = 12;

/** Maps our time windows to SearXNG's time_range values. */
const TIME_RANGE: Record<TimeWindow, string> = { d: "day", w: "week", m: "month", y: "year" };

function searxngBaseUrl(): string {
  const raw = process.env.SEARXNG_API_URL ?? "http://127.0.0.1:8888";
  return raw.replace(/\/+$/, "");
}

/** Returns up to 12 unique news items for the query. Throws a readable error when search fails. */
export async function searchNews(query: string, timeWindow: TimeWindow): Promise<NewsHit[]> {
  const params = new URLSearchParams({
    q: query,
    format: "json",
    categories: "news",
    time_range: TIME_RANGE[timeWindow],
    safesearch: "1",
  });

  let response: Response;
  try {
    response = await fetch(`${searxngBaseUrl()}/search?${params.toString()}`, {
      method: "GET",
      headers: { "User-Agent": "AI-Trainer-WebUI (news tool)" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    // Do not include the server URL: this message is shown to the user.
    const reason =
      error instanceof Error && error.name === "TimeoutError" ? "request timed out" : "network error";
    throw new Error(`Unable to reach the SearXNG search server (${reason}). Check that it is running.`);
  }

  if (!response.ok) {
    throw new Error(`SearXNG request failed (HTTP ${response.status}). Check that JSON output is enabled.`);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("SearXNG returned a non-JSON response.");
  }
  return parseNewsPayload(payload, MAX_HITS);
}
