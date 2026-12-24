// src/features/learning/trends/actions.ts
/**
 * Server Action for Trends & Latest News. Builds the search query, searches the news in
 * the chosen time window, then asks the signed-in user's model to summarise the results.
 */
"use server";

import { unstable_rethrow } from "next/navigation";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { safeParse } from "@/lib/validate";
import { TIME_WINDOWS, TrendsFormSchema, type TrendsFormValues, type TrendsResponse } from "./types";
import { searchNews } from "./lib/news-search";
import { buildNewsQuery } from "./lib/query";
import { sortNewestFirst, type NewsHit } from "./lib/parse-news";
import { summariseNews } from "./lib/summarise";

/** Errors come back as values: production replaces thrown Server Action messages with a generic one. */
export async function trendsAction(
  input: TrendsFormValues,
): Promise<{ ok: true; data: TrendsResponse } | { ok: false; error: string }> {
  await validateIdentity();
  try {
    return { ok: true, data: await findTrends(input) };
  } catch (error) {
    unstable_rethrow(error);
    return { ok: false, error: error instanceof Error ? error.message : "The news search failed. Please try again." };
  }
}

async function findTrends(input: TrendsFormValues): Promise<TrendsResponse> {
  const form = safeParse(TrendsFormSchema, input, "Invalid trends request");
  const windowLabel = TIME_WINDOWS.find((w) => w.value === form.time_window)?.label ?? "Past week";
  const generated_at = new Date().toISOString();
  const query = buildNewsQuery(form.topic, form.latest_only);
  const base = { topic: form.topic, time_window: form.time_window, generated_at, query_used: query };

  const found = await searchNews(query, form.time_window);
  // Latest-only puts the newest stories first. Otherwise keep the engine's order.
  const hits: NewsHit[] = form.latest_only ? sortNewestFirst(found) : found;
  if (hits.length === 0) {
    return {
      ...base,
      summary: "",
      items: [],
      note: `No news found for "${query}" in the ${windowLabel.toLowerCase()}. Try a longer time window or a broader topic.`,
    };
  }

  const outcome = await summariseNews(form.topic, windowLabel, hits);
  if (!outcome.ok) {
    return {
      ...base,
      summary: "",
      items: hits,
      note: `The AI summary could not be made, so the headlines are shown without one. (${outcome.error})`,
    };
  }

  // If the model picked nothing usable, show the headlines rather than an empty list.
  const pickedNone = outcome.items.length === 0;
  return {
    ...base,
    summary: outcome.summary,
    items: pickedNone ? hits : outcome.items,
    note: pickedNone ? "The AI summary did not pick any items, so all headlines are shown." : undefined,
  };
}
