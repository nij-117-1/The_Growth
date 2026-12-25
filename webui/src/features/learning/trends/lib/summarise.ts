// src/features/learning/trends/lib/summarise.ts
/**
 * Server-only AI step for Trends. The model writes a short summary from the headlines
 * and snippets it is given, then picks items by URL. Any pick whose URL is not in the
 * list is dropped, so every item shown came from the search.
 */
import "server-only";
import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/learning/lib/structured";
import { newSeed } from "@/lib/seed";
import { stripUnlistedLinks } from "@/features/learning/resource-suggestor/lib/sources";
import { normalizeNewsUrl, type NewsHit } from "./parse-news";

const INSTRUCTIONS = `You summarise recent news for a learner who follows a topic.

Use only the headlines and snippets in the list. Do not add facts, names, numbers, or dates that the list does not state. If the list is thin, say so.

Write summary in Markdown with two sections:
## Key trends: 3 to 5 bullet points. Name each trend and the items that show it.
## What to watch: 2 to 3 bullet points on what a learner should follow next.

Then write picks: 5 to 10 items from the list that matter most for this topic. For each pick, copy its url exactly as written in the list, and write why_it_matters: one sentence on why a learner should read it.`;

const pickSchema = z.object({
  summary: z.string(),
  picks: z.array(z.object({ url: z.string(), why_it_matters: z.string() })).max(10),
});

export type SummaryOutcome =
  | { ok: true; summary: string; items: Array<NewsHit & { why_it_matters: string }> }
  | { ok: false; error: string };

function formatHits(hits: readonly NewsHit[]): string {
  return hits
    .map((hit, i) => {
      const date = hit.published_at ? hit.published_at.slice(0, 10) : "date unknown";
      return `[${i + 1}] ${hit.title} (${hit.host}, ${date})\nurl: ${hit.url}\nsnippet: ${hit.snippet || "none"}`;
    })
    .join("\n\n");
}

/** Summarises the headlines and picks items. Never throws: failures come back as ok: false. */
export async function summariseNews(
  topic: string,
  windowLabel: string,
  hits: readonly NewsHit[],
): Promise<SummaryOutcome> {
  try {
    const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
    const result = await runStructured({
      client,
      modelName,
      instructions: INSTRUCTIONS,
      sections: [
        { label: "Variation seed (use it to vary the wording on every run)", value: newSeed("trends") },
        { label: "Topic", value: topic },
        { label: "Time window", value: windowLabel },
        { label: "Headlines (the only items you may use)", value: formatHits(hits) },
      ],
      schema: pickSchema,
      toolName: "return_news_trends",
      toolDescription: "Return the trends summary and the picked news items, using their urls from the list.",
      temperature: 0.4,
    });
    if (!result.ok) return { ok: false, error: result.error };

    const byUrl = new Map(hits.map((hit) => [hit.url, hit] as const));
    const seen = new Set<string>();
    const items: Array<NewsHit & { why_it_matters: string }> = [];
    for (const pick of result.data.picks) {
      const key = normalizeNewsUrl(pick.url);
      if (!key || seen.has(key)) continue;
      const hit = byUrl.get(key);
      if (!hit) continue;
      seen.add(key);
      items.push({ ...hit, why_it_matters: stripUnlistedLinks(pick.why_it_matters) });
    }
    const summary = stripUnlistedLinks(result.data.summary, hits.map((hit) => hit.url));
    return { ok: true, summary, items };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "The AI summary failed." };
  }
}
