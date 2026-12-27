/** Web access for Deep mode: the self-hosted SearXNG instance and public pages only. Server-only. */
import "server-only";
import { safeGet } from "@/features/utilities/rss/lib/safe-get";
import { searchSearxNg } from "@/features/utilities/web-search/lib/searxng";
import type { Web } from "./agent";
import { htmlToText } from "./html-text";

/** Per page, so two reads stay within about 3,000 tokens. */
const PAGE_TEXT_CHARS = 6_000;
const RESULTS = 5;

export const readerWeb: Web = {
  async search(query) {
    const page = await searchSearxNg(
      { query, engine: "searxng", result_count: "5", region: "wt-wt", time_range: "any", safe_search: "-1", page: 1 },
      RESULTS,
    );
    return page.results.map((r) => ({ title: r.title.slice(0, 200), url: r.url, snippet: r.snippet.slice(0, 300) }));
  },
  async read(url) {
    let body: string;
    try {
      // Refuses local and private addresses, caps the size and has a deadline.
      body = (await safeGet(url)).text;
    } catch {
      return "That page could not be read. Use its snippet or another result.";
    }
    if (body.slice(0, 1000).startsWith("%PDF") || body.includes("\0")) return "That link is not a text page.";
    return htmlToText(body).slice(0, PAGE_TEXT_CHARS) || "The page has no readable text without JavaScript.";
  },
};
