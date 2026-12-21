// src/features/learning/arxiv/lib/atom.ts
/**
 * Parses the Atom feed the arXiv API returns, and builds search queries for it.
 * Pure, so it runs in plain Node tests.
 */
import { XMLParser } from "fast-xml-parser";
import type { Paper } from "../types";
import { parseArxivId } from "./arxiv-id";

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_", processEntities: true });

function asArray<T>(value: T | T[] | undefined): T[] {
  if (value === undefined || value === null) return [];
  return Array.isArray(value) ? value : [value];
}

function clean(value: unknown): string {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
}

/** Reads papers from an Atom payload. Entries without a valid arXiv id (such as API errors) are dropped. */
export function parseAtomFeed(xml: string): Paper[] {
  let feed: { feed?: { entry?: unknown } };
  try {
    feed = parser.parse(xml) as typeof feed;
  } catch {
    return [];
  }
  const papers: Paper[] = [];
  const seen = new Set<string>();
  for (const raw of asArray(feed.feed?.entry)) {
    if (!raw || typeof raw !== "object") continue;
    const entry = raw as Record<string, unknown>;
    const id = typeof entry.id === "string" ? parseArxivId(entry.id) : null;
    if (!id || seen.has(id)) continue;
    const title = clean(entry.title);
    if (!title) continue;
    seen.add(id);

    const authors = asArray(entry.author as { name?: unknown } | { name?: unknown }[])
      .map((a) => clean(a?.name))
      .filter(Boolean);
    const categories = asArray(entry.category as { "@_term"?: string } | { "@_term"?: string }[])
      .map((c) => c?.["@_term"] ?? "")
      .filter(Boolean);
    const primary = (entry["arxiv:primary_category"] as { "@_term"?: string } | undefined)?.["@_term"];

    papers.push({
      id,
      title,
      authors,
      abstract: clean(entry.summary),
      published: clean(entry.published),
      updated: clean(entry.updated),
      primary_category: primary ?? categories[0] ?? "",
      categories,
      abs_url: `https://arxiv.org/abs/${id}`,
      pdf_url: `https://arxiv.org/pdf/${id}`,
    });
  }
  return papers;
}

const STOP_WORDS = new Set(
  "a an and are as at be by for from how i in into is it of on or that the this to using was what with about want learn read papers paper research".split(" "),
);

/**
 * Turns what the user typed into an arXiv search_query, or null when nothing searchable is left.
 * Keeps up to 6 keywords, all of which must match.
 */
export function buildArxivQuery(interest: string): string | null {
  const words = interest
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
  const unique = [...new Set(words)].slice(0, 6);
  if (unique.length === 0) return null;
  return unique.map((w) => `all:${w}`).join(" AND ");
}
