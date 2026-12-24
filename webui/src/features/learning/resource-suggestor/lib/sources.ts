// src/features/learning/resource-suggestor/lib/sources.ts
/**
 * Pure helpers for web-mode links. The model may only recommend URLs that came
 * from a search, so every link is checked here against the candidate list.
 * No server-only imports, so this runs in plain Node tests.
 */

/** A search hit that the model is allowed to recommend. */
export interface SourceCandidate {
  title: string;
  url: string;
  host: string;
  snippet: string;
  query: string;
}

/** Returns the URL in a stable form (http/https only, no fragment, no trailing slash), or null. */
export function normalizeUrl(raw: string): string | null {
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

/** Keeps the first hit per normalized URL, in order, up to `max` hits. */
export function dedupeCandidates(hits: readonly SourceCandidate[], max: number): SourceCandidate[] {
  const seen = new Set<string>();
  const out: SourceCandidate[] = [];
  for (const hit of hits) {
    const key = normalizeUrl(hit.url);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push({ ...hit, url: key });
    if (out.length >= max) break;
  }
  return out;
}

/**
 * Keeps only resources whose URL matches a candidate. Each kept resource gets the
 * candidate's canonical URL and `verified: true`. Resources with no match are dropped.
 */
export function keepListedResources<T extends { url?: string }>(
  resources: readonly T[],
  candidates: readonly SourceCandidate[],
): (T & { url: string; verified: true })[] {
  const byUrl = new Map(candidates.map((c) => [c.url, c.url] as const));
  const kept: (T & { url: string; verified: true })[] = [];
  for (const resource of resources) {
    const key = resource.url ? normalizeUrl(resource.url) : null;
    const canonical = key ? byUrl.get(key) : undefined;
    if (canonical) kept.push({ ...resource, url: canonical, verified: true });
  }
  return kept;
}

const MARKDOWN_LINK = /!?\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g;
const BARE_URL = /<?\b(?:https?:\/\/|www\.)[^\s<>()\]]+>?/gi;

/**
 * Removes links the model wrote that did not come from a search, so an invented address is never
 * shown as a real one. Link text is kept. URLs in `allowed` stay as they are.
 */
export function stripUnlistedLinks(text: string, allowed: readonly string[] = []): string {
  const ok = new Set(allowed.map((url) => normalizeUrl(url)).filter(Boolean));
  const listed = (url: string) => ok.has(normalizeUrl(url.replace(/^<|[>.,;:!?]+$/g, "")));
  const kept: string[] = [];
  const hold = (value: string) => `\u0000${kept.push(value) - 1}\u0000`;
  return text
    .replace(MARKDOWN_LINK, (match, label: string, url: string) => (listed(url) ? hold(match) : label))
    .replace(BARE_URL, (url) => {
      if (listed(url)) return url;
      return "(link removed: not checked)" + (/[.,;:!?]+$/.exec(url)?.[0] ?? "");
    })
    .replace(/\u0000(\d+)\u0000/g, (_, index: string) => kept[Number(index)]);
}
