/** Read-only research tools: web, news, arXiv and the saved RSS feeds. */
import { z } from "zod";
import { getPaperText, searchPapers } from "@/features/learning/arxiv/lib/arxiv-client";
import { parseArxivId } from "@/features/learning/arxiv/lib/arxiv-id";
import { buildArxivQuery } from "@/features/learning/arxiv/lib/atom";
import { searchNews } from "@/features/learning/trends/lib/news-search";
import { fetchFeed } from "@/features/utilities/rss/lib/fetch-feed";
import { readFeeds } from "@/features/utilities/rss/lib/store";
import { searchSearxNg } from "@/features/utilities/web-search/lib/searxng";
import type { SearchRequest } from "@/features/utilities/web-search/types";
import { readTool } from "../../define";
import { clip } from "./text";

const PAPER_PART_CHARS = 12_000;
const timeRange = z.enum(["any", "d", "w", "m", "y"]);

/** Web search through the shared self-hosted SearXNG instance. */
async function webSearch(query: string, time_range: SearchRequest["time_range"]) {
  const request: SearchRequest = {
    query, engine: "searxng", result_count: "10", region: "wt-wt", time_range, safe_search: "-1", page: 1,
  };
  let page;
  try {
    page = await searchSearxNg(request, 8);
  } catch (error) {
    const reason = error instanceof Error ? error.message : "failed";
    throw new Error(`Web search is unavailable. ${reason}`);
  }
  return page.results.map((r) => ({ title: clip(r.title, 200), url: r.url, snippet: clip(r.snippet, 400) }));
}

export function researcherTools(username: string) {
  return {
    web_search: readTool({
      id: "web_search",
      description: "Search the web. Returns titles, links and short snippets, not full pages.",
      input: z.object({
        query: z.string().trim().min(1).max(300).describe("What to search for"),
        time_range: timeRange.default("any").describe("Age limit: any, d (day), w, m, y"),
      }),
      run: async ({ query, time_range }) => ({ results: await webSearch(query, time_range) }),
    }),
    research_news: readTool({
      id: "research_news",
      description: "Find recent news and trends on a topic. Returns headlines, links and dates.",
      input: z.object({
        topic: z.string().trim().min(2).max(200).describe("Topic to look for"),
        time_window: z.enum(["d", "w", "m", "y"]).default("w").describe("d, w, m or y"),
      }),
      run: async ({ topic, time_window }) => ({
        items: (await searchNews(topic, time_window)).map((hit) => ({ ...hit, snippet: clip(hit.snippet, 300) })),
      }),
    }),
    arxiv_search: readTool({
      id: "arxiv_search",
      description: "Search arXiv for research papers. Returns ids, titles, authors, abstracts and links.",
      input: z.object({
        keywords: z.string().trim().min(2).max(200).describe("A few topic keywords; all must match"),
        sort: z.enum(["relevance", "date"]).default("relevance").describe("relevance, or date for newest"),
      }),
      run: async ({ keywords, sort }) => {
        const query = buildArxivQuery(keywords);
        if (!query) throw new Error("Give at least one specific keyword.");
        const papers = await searchPapers(query, sort, 6);
        return {
          papers: papers.map((p) => ({
            id: p.id, title: p.title, authors: p.authors.slice(0, 5), published: p.published.slice(0, 10),
            url: p.abs_url, abstract: clip(p.abstract, 900),
          })),
        };
      },
    }),
    arxiv_read_paper: readTool({
      id: "arxiv_read_paper",
      description: "Read the text of one arXiv paper, one part at a time. Some papers have no readable text.",
      input: z.object({
        paper: z.string().trim().min(3).max(200).describe("arXiv id or arxiv.org link"),
        part: z.number().int().min(1).max(40).default(1).describe("Part number, starting at 1"),
      }),
      run: async ({ paper, part }) => {
        const id = parseArxivId(paper);
        if (!id) throw new Error("That is not an arXiv id or arxiv.org link.");
        const text = await getPaperText(id);
        if (!text) throw new Error("This paper has no readable HTML version. Use its abstract.");
        const parts = Math.ceil(text.length / PAPER_PART_CHARS);
        if (part > parts) throw new Error(`This paper has only ${parts} parts.`);
        return {
          url: `https://arxiv.org/abs/${id}`, part, parts,
          text: text.slice((part - 1) * PAPER_PART_CHARS, part * PAPER_PART_CHARS),
        };
      },
    }),
    rss_list_feeds: readTool({
      id: "rss_list_feeds",
      description: "List the RSS feeds saved in the app.",
      input: z.object({}),
      run: async () => ({
        feeds: (await readFeeds(username)).filter((f) => f.enabled).map((f) => ({ id: f.id, name: f.name, category: f.category })),
      }),
    }),
    rss_latest_items: readTool({
      id: "rss_latest_items",
      description: "Read the newest posts from saved RSS feeds, optionally one feed or matching a word.",
      input: z.object({
        feed_id: z.string().max(100).optional().describe("Feed id from rss_list_feeds; omit for all"),
        query: z.string().trim().max(100).optional().describe("Only posts containing this text"),
        limit: z.number().int().min(1).max(20).default(10).describe("How many posts"),
      }),
      run: async ({ feed_id, query, limit }) => {
        const enabled = (await readFeeds(username)).filter((f) => f.enabled);
        const chosen = feed_id ? enabled.filter((f) => f.id === feed_id) : enabled.slice(0, 20);
        if (feed_id && !chosen.length) throw new Error("No saved feed has that id.");
        const failed: string[] = [];
        const lists = await Promise.all(
          chosen.map((feed) =>
            fetchFeed(feed).then((result) => result.items, () => {
              failed.push(feed.name);
              return [];
            }),
          ),
        );
        const needle = query?.toLowerCase();
        const time = (value: string) => Date.parse(value) || 0;
        const items = lists
          .flat()
          .filter((i) => !needle || `${i.title} ${i.description}`.toLowerCase().includes(needle))
          .sort((a, b) => time(b.pubDate) - time(a.pubDate))
          .slice(0, limit)
          .map((i) => ({
            title: clip(i.title, 200), url: i.link, feed: i.feedName, date: i.pubDate,
            summary: clip(i.description.replace(/<[^>]*>/g, " ").replace(/\s+/g, " "), 400),
          }));
        return { items, failed_feeds: failed };
      },
    }),
  };
}
