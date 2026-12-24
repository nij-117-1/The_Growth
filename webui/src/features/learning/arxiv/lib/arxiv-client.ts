// src/features/learning/arxiv/lib/arxiv-client.ts
/**
 * Server-only arXiv access. Calls are spaced at least 3 seconds apart (arXiv's usage
 * guideline), and paper full text is cached on disk so each paper is fetched once.
 * Only arxiv.org hosts are ever requested.
 */
import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { dataPath } from "@/lib/data-dir";
import type { Paper, PaperSort } from "../types";
import { parseAtomFeed } from "./atom";
import { htmlToPaperText } from "./html-text";

const API_URL = "https://export.arxiv.org/api/query";
const HTML_BASE = "https://arxiv.org/html";
const USER_AGENT = "AI-Trainer-WebUI (learning tool)";
const REQUEST_TIMEOUT_MS = 30_000;
const MIN_GAP_MS = 3_000;
const MAX_HTML_BYTES = 5_000_000;
const MAX_TEXT_CHARS = 400_000;

let queue: Promise<unknown> = Promise.resolve();
let lastCallAt = 0;

/** Runs API calls one at a time, at least MIN_GAP_MS apart. */
function spaced<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const wait = lastCallAt + MIN_GAP_MS - Date.now();
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    lastCallAt = Date.now();
    return task();
  });
  queue = run.catch(() => undefined);
  return run;
}

async function getText(url: string): Promise<{ status: number; body: string }> {
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "*/*" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      redirect: "follow",
    });
    return { status: response.status, body: await response.text() };
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    throw new Error(`Unable to reach arXiv (${timedOut ? "request timed out" : "network error"}).`);
  }
}

/** Searches arXiv. Returns up to `limit` papers. Throws a readable error when arXiv is unreachable. */
export async function searchPapers(query: string, sort: PaperSort, limit = 10): Promise<Paper[]> {
  const params = new URLSearchParams({
    search_query: query,
    start: "0",
    max_results: String(limit),
    sortBy: sort === "date" ? "submittedDate" : "relevance",
    sortOrder: "descending",
  });
  const { status, body } = await spaced(() => getText(`${API_URL}?${params.toString()}`));
  if (status !== 200) throw new Error(`arXiv search failed (HTTP ${status}). Try again in a moment.`);
  return parseAtomFeed(body);
}

/** Looks up one paper by id. Returns null when arXiv does not know the id. */
export async function fetchPaper(id: string): Promise<Paper | null> {
  const params = new URLSearchParams({ id_list: id, max_results: "1" });
  const { status, body } = await spaced(() => getText(`${API_URL}?${params.toString()}`));
  if (status !== 200) throw new Error(`arXiv lookup failed (HTTP ${status}). Try again in a moment.`);
  return parseAtomFeed(body)[0] ?? null;
}

function textCacheFile(id: string): string {
  return dataPath("arxiv-text", `${id.replace(/[^a-z0-9.\-]/gi, "_")}.txt`);
}

/**
 * Full paper text from arXiv's HTML version, or null when the paper has no HTML version.
 * Cached on disk after the first successful read.
 */
export async function getPaperText(id: string): Promise<string | null> {
  const file = textCacheFile(id);
  try {
    return await fs.readFile(file, "utf8");
  } catch {
    // Not cached yet.
  }

  const { status, body } = await getText(`${HTML_BASE}/${id}`);
  // A busy or failing server is not the same as "this paper has no HTML version".
  if (status === 429 || status >= 500) throw new Error(`arXiv could not send the paper text (HTTP ${status}).`);
  if (status !== 200 || body.length > MAX_HTML_BYTES) return null;

  const text = htmlToPaperText(body).slice(0, MAX_TEXT_CHARS);
  if (text.length < 500) return null;

  try {
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, text, "utf8");
  } catch (error) {
    console.error("[arxiv] Could not cache paper text:", error); // The text is still usable.
  }
  return text;
}
