/**
 * Pure rules for asking about a PDF: which pages to read and how to link page
 * citations. Client-safe, no I/O. A 3000-page book is far too big to send to a
 * model, so only the pages that fit the budget are sent.
 */
import { z } from "zod";

export const ASK_SCOPES = ["page", "chapter", "book"] as const;
export type AskScope = (typeof ASK_SCOPES)[number];

/** Character budgets (about 4 characters to a token). */
export const PAGE_CHARS = 8000;
export const CONTEXT_CHARS = 48_000;
const MAX_MATCHED_PAGES = 10;

const pageNumber = z.number().int().min(1).max(20_000);

export const AskSchema = z.object({
  question: z.string().trim().min(1).max(2000),
  scope: z.enum(ASK_SCOPES),
  page: pageNumber,
  /** Selected text the question is about. */
  quote: z.string().max(5000).optional(),
  range: z.object({ from: pageNumber, to: pageNumber }).optional(),
  /** Text of the open page and its neighbours, for the "page" scope. */
  pages: z.array(z.object({ page: pageNumber, text: z.string().max(PAGE_CHARS) })).max(3).optional(),
  /** JPEG of the open page, base64 without the data: prefix. */
  image: z.string().max(4_000_000).optional(),
  history: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(8000) })).max(8),
});

export type AskRequest = z.infer<typeof AskSchema>;

/** One line of the streamed reply. */
export type AskEvent =
  | { type: "status"; text: string }
  | { type: "pages"; pages: number[] }
  | { type: "delta"; text: string }
  | { type: "error"; text: string }
  | { type: "done" };

export interface PageText {
  page: number;
  text: string;
}

const STOP = new Set(
  ("a an and are as at be but by can do does explain for from give how i in is it its me of on or please book chapter page " +
    "tell that the this to was what when where which who why with you about").split(" "),
);

export function tokenize(text: string): string[] {
  return (text.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [])
    .filter((word) => word.length > 1 && !STOP.has(word))
    .map((word) => (word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word));
}

/** BM25 over pages. Returns the numbers of matching pages, best first. */
export function rankPages(pages: readonly PageText[], query: string): number[] {
  const terms = [...new Set(tokenize(query))];
  if (!terms.length || !pages.length) return [];
  const wanted = new Set(terms);
  const seen = new Map<string, number>();
  const docs = pages.map(({ page, text }) => {
    const words = tokenize(text);
    const counts = new Map<string, number>();
    for (const word of words) if (wanted.has(word)) counts.set(word, (counts.get(word) ?? 0) + 1);
    for (const word of counts.keys()) seen.set(word, (seen.get(word) ?? 0) + 1);
    return { page, counts, length: words.length };
  });
  const average = docs.reduce((sum, doc) => sum + doc.length, 0) / docs.length || 1;
  return docs
    .map((doc) => {
      let score = 0;
      for (const [term, count] of doc.counts) {
        const found = seen.get(term) ?? 0;
        const rarity = Math.log(1 + (docs.length - found + 0.5) / (found + 0.5));
        score += (rarity * count * 2.2) / (count + 1.2 * (0.25 + (0.75 * doc.length) / average));
      }
      return { page: doc.page, score };
    })
    .filter((doc) => doc.score > 0)
    .sort((a, b) => b.score - a.score || a.page - b.page)
    .map((doc) => doc.page);
}

/**
 * The pages to send, in reading order. A range that fits is sent whole. Otherwise
 * the best matches are sent, after the first two pages of the range or (when
 * nothing matches) pages spread evenly through it.
 */
export function pickPages(pages: readonly PageText[], query: string, isChapter: boolean): PageText[] {
  const readable = pages.filter((p) => p.text.trim()).map((p) => ({ page: p.page, text: p.text.slice(0, PAGE_CHARS) }));
  if (readable.reduce((sum, p) => sum + p.text.length, 0) <= CONTEXT_CHARS) return readable;

  const matches = rankPages(readable, query).slice(0, MAX_MATCHED_PAGES);
  let order = matches;
  if (isChapter) order = [...readable.slice(0, 2).map((p) => p.page), ...matches];
  if (!matches.length) {
    const step = Math.ceil(readable.length / MAX_MATCHED_PAGES);
    order = readable.filter((_, i) => i % step === 0).map((p) => p.page);
  }

  const byNumber = new Map(readable.map((p) => [p.page, p]));
  const picked = new Map<number, PageText>();
  let used = 0;
  for (const number of order) {
    const found = byNumber.get(number);
    if (!found || picked.has(number) || used + found.text.length > CONTEXT_CHARS) continue;
    picked.set(number, found);
    used += found.text.length;
  }
  return [...picked.values()].sort((a, b) => a.page - b.page);
}

export interface Heading {
  title: string;
  depth: number;
  page: number;
}

export interface Chapter {
  title: string;
  from: number;
  to: number;
}

/** Above this, a top-level entry is probably a "Part", so its sub-entry is used. */
const LONG_CHAPTER = 60;

/** The table of contents entry that holds `page`, or null when there is none. */
export function chapterAt(outline: readonly Heading[], page: number, pageCount: number): Chapter | null {
  const at = (depth: number): Chapter | null => {
    let start = -1;
    for (let i = 0; i < outline.length; i++) {
      const h = outline[i];
      if (h.depth <= depth && h.page <= page && (start < 0 || h.page >= outline[start].page)) start = i;
    }
    if (start < 0) return null;
    const next = outline.find((h, i) => i > start && h.depth <= depth && h.page > outline[start].page);
    return { title: outline[start].title, from: outline[start].page, to: next ? next.page - 1 : pageCount };
  };
  const top = at(0);
  if (!top || top.to - top.from < LONG_CHAPTER) return top;
  return at(1) ?? top;
}

/** Turns "[p. 12]" and "[pp. 12-14, 20]" into links the reader can jump with. */
export function linkCitations(markdown: string): string {
  return markdown.replace(/\[(pp?\.\s*\d[\d\s,–-]*)\](?!\()/g, (_, inner: string) =>
    inner
      .split(",")
      .map((part, i) => {
        const number = /\d+/.exec(part)?.[0];
        const label = part.trim().replace(/^pp?\.\s*/, "");
        return number ? `[${i ? "" : "p. "}${label}](#page-${number})` : part;
      })
      .join(", "),
  );
}
