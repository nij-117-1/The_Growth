// src/features/utilities/rss/lib/rss-parser.ts
/**
 * Parses RSS 2.0 and Atom XML into normalized RssFeedItem[] using
 * fast-xml-parser. Normalizes dates to ISO-8601, extracts media enclosures,
 * and flattens single/array nodes so downstream code never handles XML shapes.
 */
import { XMLParser } from "fast-xml-parser";
import type { RssFetchResult, RssFeedItem } from "../types";
import { decodeEntities, htmlToText } from "./html-text";
import { FeedError } from "./safe-get";

const MAX_CONTENT = 10_000;
const MAX_SUMMARY = 500;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  parseTagValue: false,
  parseAttributeValue: false,
  trimValues: true,
  cdataPropName: "__cdata",
});

/** Coerces a possibly-object XML value (cdata/text node) into a string. */
function textOf(value: unknown): string {
  if (value === undefined || value === null) return "";
  if (typeof value === "string" || typeof value === "number") {
    return String(value).trim();
  }
  if (Array.isArray(value)) return value.map(textOf).filter(Boolean).join(" ");
  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    if (obj.__cdata !== undefined) return textOf(obj.__cdata);
    if (obj["#text"] !== undefined) return textOf(obj["#text"]);
  }
  return "";
}

/** One-line plain text for titles, names, and labels. */
function lineOf(value: unknown): string {
  return decodeEntities(textOf(value)).replace(/\s+/g, " ").trim();
}

/** Normalizes any RSS/Atom date to ISO-8601 (or empty when unparseable). */
function normalizeDate(value: unknown): string {
  const raw = textOf(value);
  if (!raw) return "";
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? "" : parsed.toISOString();
}

/** Wraps a scalar-or-array XML node as an array. */
function asArray<T>(value: T | T[] | undefined | null): T[] {
  if (value === undefined || value === null) return [];
  return Array.isArray(value) ? value : [value];
}

/**
 * Keeps only http(s) links so a feed cannot inject javascript: or data: URLs.
 * Relative links resolve against the feed's own address, never against this app.
 */
function safeLink(value: string, base: string): string {
  if (!value) return "";
  try {
    const url = new URL(value, base || undefined);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

interface MediaNode {
  "@_url"?: string;
  "@_type"?: string;
  "@_medium"?: string;
}

/** Extracts the first image among <enclosure>, <media:content>, and <media:thumbnail>. */
function extractImage(base: string, ...nodes: unknown[]): { url: string; type: string } | undefined {
  for (const node of nodes.flatMap((n) => asArray(n as MediaNode | MediaNode[] | undefined))) {
    const type = textOf(node?.["@_type"]) || (node?.["@_medium"] === "image" ? "image" : "");
    if (type && !type.startsWith("image")) continue;
    const url = safeLink(textOf(node?.["@_url"]), base);
    if (url) return { url, type: type || "image" };
  }
  return undefined;
}

/** Plain summary and full text from the feed's HTML fields. */
function textFields(summaryHtml: string, contentHtml: string) {
  const summary = htmlToText(summaryHtml);
  const full = htmlToText(contentHtml);
  const content = full.length >= summary.length ? full : summary;
  return {
    description: (summary || content).replace(/\s+/g, " ").slice(0, MAX_SUMMARY),
    content: content.length > MAX_CONTENT ? `${content.slice(0, MAX_CONTENT)}…` : content,
  };
}

/** Feed context every item needs. */
interface Context {
  feedId: string;
  feedName: string;
  base: string;
}

interface RssItemNode {
  title?: unknown;
  link?: unknown;
  guid?: unknown;
  pubDate?: unknown;
  "dc:date"?: unknown;
  description?: unknown;
  "content:encoded"?: unknown;
  author?: unknown;
  "dc:creator"?: unknown;
  category?: unknown;
  enclosure?: unknown;
  "media:content"?: unknown;
  "media:thumbnail"?: unknown;
}

function parseRssItem(node: RssItemNode, { feedId, feedName, base }: Context): RssFeedItem {
  const description = textOf(node.description);
  const title = lineOf(node.title);
  const link = safeLink(decodeEntities(textOf(node.link)), base);
  return {
    guid: textOf(node.guid) || link || `${feedId}-${title.slice(0, 64)}-${description.slice(0, 64)}`,
    title: title || "Untitled",
    link,
    ...textFields(description, textOf(node["content:encoded"])),
    pubDate: normalizeDate(node.pubDate ?? node["dc:date"]),
    author: lineOf(node.author) || lineOf(node["dc:creator"]),
    categories: asArray(node.category).map(lineOf).filter(Boolean),
    media: extractImage(base, node.enclosure, node["media:content"], node["media:thumbnail"]),
    feedId,
    feedName,
  };
}

interface RssChannelNode {
  title?: unknown;
  link?: unknown;
  description?: unknown;
  item?: unknown;
}

function parseRss(root: Record<string, unknown>, context: Context): RssFetchResult {
  const channel = root.channel as RssChannelNode | undefined;
  const items = asArray<RssItemNode>(channel?.item as RssItemNode).map((node) => parseRssItem(node, context));
  return {
    source: {
      title: lineOf(channel?.title),
      link: safeLink(textOf(channel?.link), context.base),
      description: htmlToText(textOf(channel?.description)),
    },
    items,
    fetchedAt: new Date().toISOString(),
    fromCache: false,
  };
}

interface AtomEntryNode {
  title?: unknown;
  link?: unknown;
  id?: unknown;
  updated?: unknown;
  published?: unknown;
  summary?: unknown;
  content?: unknown;
  author?: unknown;
  category?: unknown;
}

/** The readable page among an Atom node's links: rel="alternate" or no rel. */
function atomLink(node: unknown, base: string): string {
  const links = asArray(node as { "@_href"?: string; "@_rel"?: string } | undefined);
  const best = links.find((link) => !link["@_rel"] || link["@_rel"] === "alternate") ?? links[0];
  return safeLink(best?.["@_href"] ?? "", base);
}

function parseAtom(root: Record<string, unknown>, { feedId, feedName, base }: Context): RssFetchResult {
  const feed = root.feed as Record<string, unknown> | undefined;
  const entries = asArray<AtomEntryNode>(feed?.entry as AtomEntryNode).map((entry) => {
    const title = lineOf(entry.title);
    const link = atomLink(entry.link, base);
    const authorName = lineOf((asArray(entry.author)[0] as { name?: unknown } | undefined)?.name ?? entry.author);
    return {
      guid: textOf(entry.id) || link || `${feedId}-${title.slice(0, 64)}`,
      title: title || "Untitled",
      link,
      ...textFields(textOf(entry.summary), textOf(entry.content)),
      pubDate: normalizeDate(entry.published ?? entry.updated),
      author: authorName,
      categories: asArray(entry.category)
        .map((c) => lineOf((c as { "@_term"?: string })["@_term"]))
        .filter(Boolean),
      media: undefined,
      feedId,
      feedName,
    };
  });

  return {
    source: {
      title: lineOf(feed?.title),
      link: atomLink(feed?.link, base),
      description: htmlToText(textOf(feed?.subtitle)),
    },
    items: entries,
    fetchedAt: new Date().toISOString(),
    fromCache: false,
  };
}

/**
 * Parses an RSS or Atom XML document into a normalized RssFetchResult.
 * `base` is the address the document came from, used for relative links.
 * @throws Error when the XML cannot be parsed or the document type is unknown.
 */
export function parseFeedXml(xml: string, feedId: string, feedName: string, base = ""): RssFetchResult {
  let root: Record<string, unknown>;
  try {
    root = parser.parse(xml) as Record<string, unknown>;
  } catch (error) {
    console.error("[RSS] XML parse failed:", error);
    throw new FeedError("The feed could not be read: its XML is broken.");
  }

  const context: Context = { feedId, feedName, base };
  let result: RssFetchResult;
  if (root.rss && typeof root.rss === "object") {
    result = parseRss(root.rss as Record<string, unknown>, context);
  } else if (root.feed && typeof root.feed === "object") {
    result = parseAtom(root, context);
  } else {
    throw new FeedError("That address is not an RSS or Atom feed. Look for a feed link, often /feed or /rss.");
  }
  // A repeated guid would collide in the list, so the first one wins.
  const unique = new Map<string, (typeof result.items)[number]>();
  for (const item of result.items) if (!unique.has(item.guid)) unique.set(item.guid, item);
  return { ...result, items: [...unique.values()].slice(0, 200) };
}
