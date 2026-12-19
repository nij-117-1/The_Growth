// src/features/dashboard/lib/quote-api.ts
/**
 * Fetches a random motivational quote from the ZenQuotes public API (no LLM, no key).
 * Server-only. Falls back to a local list when the API is slow, down, or returns bad data.
 */
import "server-only";

export type MotivationalQuote = {
  text: string;
  author: string;
};

const ZENQUOTES_URL = "https://zenquotes.io/api/random";
const TIMEOUT_MS = 4000;

const FALLBACK_QUOTES: MotivationalQuote[] = [
  { text: "A little progress each day adds up to big results.", author: "Unknown" },
  { text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
  { text: "It always seems impossible until it is done.", author: "Nelson Mandela" },
  { text: "Discipline is choosing between what you want now and what you want most.", author: "Abraham Lincoln" },
  { text: "Believe you can and you're halfway there.", author: "Theodore Roosevelt" },
];

function pickFallback(): MotivationalQuote {
  return FALLBACK_QUOTES[Math.floor(Math.random() * FALLBACK_QUOTES.length)];
}

function isQuoteRecord(value: unknown): value is { q: string; a: string } {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.q === "string" && v.q.trim() !== "" && typeof v.a === "string";
}

/** Returns a random quote on every call. Never throws. */
export async function fetchMotivationalQuote(): Promise<MotivationalQuote> {
  try {
    const res = await fetch(ZENQUOTES_URL, {
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`ZenQuotes responded with ${res.status}`);

    const data: unknown = await res.json();
    const first = Array.isArray(data) ? data[0] : undefined;
    if (!isQuoteRecord(first)) throw new Error("ZenQuotes returned an unexpected shape");

    return { text: first.q.trim(), author: first.a.trim() || "Unknown" };
  } catch (error) {
    console.error("[Dashboard] Quote API failed, using fallback:", error);
    return pickFallback();
  }
}
