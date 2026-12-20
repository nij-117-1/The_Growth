// src/features/dashboard/lib/quote-api.ts
/**
 * Fetches motivational quotes from the ZenQuotes public API (no LLM, no key).
 * Server-only. The dashboard falls back to a local list when the API is slow, down, or returns bad data.
 */
import "server-only";

export type MotivationalQuote = {
  text: string;
  author: string;
};

export type QuoteFilter = {
  /** Words that must appear in the quote text (case-insensitive). */
  keyword?: string;
  /** Text that must appear in the author name (case-insensitive). */
  author?: string;
};

const ZENQUOTES_LIST_URL = "https://zenquotes.io/api/quotes";
const TIMEOUT_MS = 4000;
const LIST_TTL_MS = 60 * 60 * 1000;

const FALLBACK_QUOTES: MotivationalQuote[] = [
  { text: "A little progress each day adds up to big results.", author: "Unknown" },
  { text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
  { text: "It always seems impossible until it is done.", author: "Nelson Mandela" },
  { text: "Discipline is choosing between what you want now and what you want most.", author: "Abraham Lincoln" },
  { text: "Believe you can and you're halfway there.", author: "Theodore Roosevelt" },
];

function pickRandom<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function pickFallback(): MotivationalQuote {
  return pickRandom(FALLBACK_QUOTES);
}

function isQuoteRecord(value: unknown): value is { q: string; a: string } {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.q === "string" && v.q.trim() !== "" && typeof v.a === "string";
}

function toQuotes(data: unknown): MotivationalQuote[] {
  if (!Array.isArray(data)) throw new Error("ZenQuotes returned an unexpected shape");
  const quotes = data.filter(isQuoteRecord).map((item) => ({ text: item.q.trim(), author: item.a.trim() || "Unknown" }));
  if (quotes.length === 0) throw new Error("ZenQuotes returned no usable quotes");
  return quotes;
}

async function getJson(url: string): Promise<unknown> {
  const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (res.status === 429) throw new RateLimitError();
  if (!res.ok) throw new Error(`ZenQuotes responded with ${res.status}`);
  return res.json();
}

export class RateLimitError extends Error {
  constructor() {
    super("The Quote API is rate-limiting requests. Try again in a minute.");
    this.name = "RateLimitError";
  }
}

// Every quote comes from one shared list. The free ZenQuotes tier allows only a few requests
// per minute, so per-request calls (one per dashboard load or button press) hit 429 quickly.
let listCache: { quotes: MotivationalQuote[]; expiresAt: number } | null = null;
let listInFlight: Promise<MotivationalQuote[]> | null = null;

async function refreshList(): Promise<MotivationalQuote[]> {
  try {
    const quotes = toQuotes(await getJson(ZENQUOTES_LIST_URL));
    listCache = { quotes, expiresAt: Date.now() + LIST_TTL_MS };
    return quotes;
  } catch (error) {
    // Keep serving the last good list when a refresh fails, even if it has expired.
    if (listCache) return listCache.quotes;
    throw error;
  } finally {
    listInFlight = null;
  }
}

async function getQuoteList(): Promise<MotivationalQuote[]> {
  if (listCache && listCache.expiresAt > Date.now()) return listCache.quotes;
  listInFlight ??= refreshList();
  return listInFlight;
}

/**
 * Picks one random quote from the cached ZenQuotes list, optionally narrowed by keyword and author.
 * Throws when the API is rate-limited, slow, down, returns bad data, or nothing matches the filter.
 */
export async function requestZenQuote(filter: QuoteFilter = {}): Promise<MotivationalQuote> {
  const keyword = filter.keyword?.trim().toLowerCase() ?? "";
  const author = filter.author?.trim().toLowerCase() ?? "";

  const matches = (await getQuoteList()).filter(
    (quote) =>
      (!keyword || quote.text.toLowerCase().includes(keyword)) &&
      (!author || quote.author.toLowerCase().includes(author)),
  );
  if (matches.length === 0) throw new Error("No quote matches those filters. Try a different keyword or author.");
  return pickRandom(matches);
}

/** Returns a random quote on every call. Never throws. */
export async function fetchMotivationalQuote(): Promise<MotivationalQuote> {
  try {
    return await requestZenQuote();
  } catch (error) {
    console.error("[Dashboard] Quote API failed, using fallback:", error);
    return pickFallback();
  }
}
