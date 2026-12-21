// src/features/learning/trends/lib/parse-news.ts
/**
 * Pure parsing of a SearXNG news payload. Keeps only http(s) links, drops duplicate
 * URLs, and turns the engine's date into ISO text (or null when the engine gave none).
 * No server-only imports, so this runs in plain Node tests.
 */

export interface NewsHit {
  title: string;
  url: string;
  host: string;
  snippet: string;
  published_at: string | null;
}

/** Returns the URL without fragment or trailing slash (http/https only), or null. */
export function normalizeNewsUrl(raw: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(raw.trim());
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
  parsed.hash = "";
  return parsed.href.replace(/\/$/, "");
}

function toHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

/** Returns the date as an ISO string, or null when it is missing or unreadable. */
export function toIsoDate(value: unknown): string | null {
  if (typeof value !== "string" || value.trim() === "") return null;
  const ms = Date.parse(value);
  return Number.isNaN(ms) ? null : new Date(ms).toISOString();
}

/** Newest first. Items without a date go last. Equal dates keep the engine's order. */
export function sortNewestFirst(hits: readonly NewsHit[]): NewsHit[] {
  const time = (hit: NewsHit): number | null => (hit.published_at ? Date.parse(hit.published_at) : null);
  return hits
    .map((hit, index) => ({ hit, index, time: time(hit) }))
    .sort((a, b) => {
      if (a.time === null && b.time === null) return a.index - b.index;
      if (a.time === null) return 1;
      if (b.time === null) return -1;
      return b.time - a.time || a.index - b.index;
    })
    .map((entry) => entry.hit);
}

/** Reads `results` from a SearXNG JSON payload, keeping the first `limit` valid, unique items. */
export function parseNewsPayload(payload: unknown, limit: number): NewsHit[] {
  const rows =
    payload && typeof payload === "object" && Array.isArray((payload as { results?: unknown }).results)
      ? ((payload as { results: unknown[] }).results)
      : [];

  const seen = new Set<string>();
  const hits: NewsHit[] = [];
  for (const entry of rows) {
    if (hits.length >= limit) break;
    if (!entry || typeof entry !== "object") continue;
    const row = entry as Record<string, unknown>;
    if (typeof row.title !== "string" || row.title.trim() === "" || typeof row.url !== "string") continue;
    const url = normalizeNewsUrl(row.url);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    hits.push({
      title: row.title.trim(),
      url,
      host: toHost(url),
      snippet: typeof row.content === "string" ? row.content.trim() : "",
      published_at: toIsoDate(row.publishedDate),
    });
  }
  return hits;
}
