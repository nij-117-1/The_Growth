// src/features/learning/resource-suggestor/lib/web-generate.ts
/**
 * Server-only web mode for the Resource Suggestor. Three steps:
 *   1. The model plans 3 to 5 search queries (topic only, no personal details).
 *   2. The queries run through the shared SearXNG instance (see web-context.ts).
 *   3. The model picks resources from the search list only. Any link not in that
 *      list is dropped, so every kept link came from a real search result.
 * If search returns nothing usable, the run falls back to AI only and says so.
 */
import "server-only";
import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/learning/lib/structured";
import { newSeed } from "@/lib/seed";
import type { ResourceSuggestorRequest, ResourceSuggestorResponse } from "../types";
import { generateResourceSuggestions } from "./generate";
import { searchCandidates } from "./web-context";
import { keepListedResources, stripUnlistedLinks, type SourceCandidate } from "./sources";

const MIN_RESOURCES = 3;
const FALLBACK_NOTE =
  "Web search returned no usable results, so these are AI suggestions. They were not checked against the web.";

const PLAN_INSTRUCTIONS = `You write web search queries that find good learning resources (courses, tutorials, books, videos, documentation) for a topic.

Write 3 to 5 short queries. Each query is about the topic and the learner's level only, for example "machine learning course for beginners with python" or "deep learning book free pdf". Do not include the learner's name, location, employer, or any other personal detail. Do not quote the form text verbatim.`;

const SELECT_INSTRUCTIONS = `You are an expert Learning Resource Advisor. Choose learning resources for the learner from the search results in the request.

Rules for links:
- Recommend only resources listed under "Search results". Never invent a resource or a link.
- Copy the url of each chosen result exactly as written in the list.
- Choose resources that bridge the learner's current background and the target topic, and that match their preferences.

Write learning_path_summary first: a brief overview of the progression.
Then write recommended_resources: 5 to 8 items, each with:
- title: the resource's title from the search results.
- type: one of book, youtube_video, blog_post, online_course, documentation, podcast, github_repo, or paper.
- author_or_creator: who made it, if the results show it, otherwise "Unknown".
- description: what it covers, based on the title and snippet.
- difficulty_level: beginner, intermediate, or advanced.
- estimated_time: approximate time to complete.
- why_recommended: the specific reason it fits this learner.
- prerequisite_knowledge: what the learner should know first.
- access_info: how to access it (for example "free, opens in the browser").
- url: the exact url from the search results.
Then write next_steps: the order to use the resources and what to do after.`;

const planSchema = z.object({
  queries: z.array(z.string().trim().min(2).max(120)).min(1).max(5),
});

const selectedResourceSchema = z.object({
  title: z.string(),
  type: z.string(),
  author_or_creator: z.string(),
  description: z.string(),
  difficulty_level: z.string(),
  estimated_time: z.string(),
  why_recommended: z.string(),
  prerequisite_knowledge: z.string(),
  access_info: z.string(),
  url: z.string(),
});

const selectSchema = z.object({
  learning_path_summary: z.string(),
  recommended_resources: z.array(selectedResourceSchema),
  next_steps: z.string(),
});

function formatCandidates(candidates: readonly SourceCandidate[]): string {
  return candidates
    .map((c, i) => `[${i + 1}] ${c.title} (${c.host})\nurl: ${c.url}\nsnippet: ${c.snippet || "none"}`)
    .join("\n\n");
}

/** Web mode. Falls back to AI only (labelled) when search gives nothing usable. */
export async function generateWebResourceSuggestions(
  input: ResourceSuggestorRequest,
): Promise<ResourceSuggestorResponse> {
  const { client, modelName } = await getLlmForCurrentUser();
  const light = await getLlmForCurrentUser({ tier: "light" });

  const planned = await runStructured({
    client: light.client,
    modelName: light.modelName,
    instructions: PLAN_INSTRUCTIONS,
    sections: [
      { label: "Background subject", value: input.background_subject },
      { label: "Target topic", value: input.target_topic },
      { label: "Additional preferences", value: input.additional_preferences },
    ],
    schema: planSchema,
    toolName: "plan_search_queries",
    toolDescription: "Return 3 to 5 web search queries for finding learning resources.",
    temperature: 0.4,
  });
  const queries = planned.ok ? planned.data.queries : [`${input.target_topic} learning resources`];

  const candidates = await searchCandidates(queries);
  if (candidates.length === 0) {
    return { ...(await generateResourceSuggestions(input)), search_mode: "llm", search_note: FALLBACK_NOTE };
  }

  const select = (retryNote?: string) =>
    runStructured({
      client,
      modelName,
      instructions: SELECT_INSTRUCTIONS,
      sections: [
        { label: "Variation seed (use it to vary the choice and wording on every run)", value: newSeed("resources") },
        { label: "Background subject", value: input.background_subject },
        { label: "Target topic", value: input.target_topic },
        { label: "Additional preferences", value: input.additional_preferences || "No specific preferences provided." },
        { label: "Search results (the only links you may use)", value: formatCandidates(candidates) },
        ...(retryNote ? [{ label: "Correction", value: retryNote }] : []),
      ],
      schema: selectSchema,
      toolName: "return_resource_suggestions",
      toolDescription: "Return the learning path summary, the chosen resources with their search-result urls, and the next steps.",
      temperature: 0.5,
    });

  let selected = await select();
  if (!selected.ok) throw new Error(selected.error);
  let resources = keepListedResources(selected.data.recommended_resources, candidates);

  if (resources.length < MIN_RESOURCES) {
    // One retry with the rule restated, so the model can fix links it invented.
    selected = await select("Your last answer used links that are not in the search results. Use only the urls listed above.");
    if (!selected.ok) throw new Error(selected.error);
    resources = keepListedResources(selected.data.recommended_resources, candidates);
  }

  if (resources.length === 0) {
    return { ...(await generateResourceSuggestions(input)), search_mode: "llm", search_note: FALLBACK_NOTE };
  }

  const dropped = selected.data.recommended_resources.length - resources.length;
  const clean = (text: string) => stripUnlistedLinks(text, candidates.map((c) => c.url));
  return {
    learning_path_summary: clean(selected.data.learning_path_summary),
    recommended_resources: resources.map((r) => ({
      ...r,
      description: clean(r.description),
      why_recommended: clean(r.why_recommended),
      prerequisite_knowledge: clean(r.prerequisite_knowledge),
      access_info: clean(r.access_info),
    })),
    next_steps: clean(selected.data.next_steps),
    status: "success",
    search_mode: "web",
    sources: candidates.map((c) => ({ title: c.title, url: c.url, host: c.host })),
    search_note:
      dropped > 0
        ? `${dropped} suggestion${dropped === 1 ? "" : "s"} used a link that was not in the search results and ${dropped === 1 ? "was" : "were"} removed.`
        : undefined,
  };
}
