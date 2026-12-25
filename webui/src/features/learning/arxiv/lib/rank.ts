// src/features/learning/arxiv/lib/rank.ts
/**
 * Server-only AI step for suggestions. The model ranks the papers it is given and writes
 * one line on why each is worth reading. It picks by arXiv id only. Ids not in the list are dropped.
 */
import "server-only";
import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/learning/lib/structured";
import type { Paper } from "../types";
import { parseArxivId } from "./arxiv-id";

const INSTRUCTIONS = `You help a learner choose research papers from arXiv.

Use only the papers in the list. Do not invent titles, authors, results, or ids.
Pick up to 6 papers that best match the learner's interest. Copy each id exactly as written in the list.
For each pick, write why_read: one or two sentences on why this paper suits the learner, based on its abstract.
Order the picks from most to least useful.`;

const rankSchema = z.object({
  picks: z.array(z.object({ id: z.string(), why_read: z.string() })).max(6),
});

export type RankOutcome =
  | { ok: true; picks: Array<{ paper: Paper; why_read: string }> }
  | { ok: false; error: string };

function formatPapers(papers: readonly Paper[]): string {
  return papers
    .map((p, i) => `[${i + 1}] ${p.title}\nid: ${p.id}\nauthors: ${p.authors.slice(0, 4).join(", ")}\npublished: ${p.published.slice(0, 10)}\nabstract: ${p.abstract.slice(0, 900)}`)
    .join("\n\n");
}

export async function rankPapers(interest: string, papers: readonly Paper[]): Promise<RankOutcome> {
  try {
    const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
    const result = await runStructured({
      client,
      modelName,
      instructions: INSTRUCTIONS,
      sections: [
        { label: "Learner's interest", value: interest },
        { label: "Papers (the only ones you may pick)", value: formatPapers(papers) },
      ],
      schema: rankSchema,
      toolName: "rank_arxiv_papers",
      toolDescription: "Return the best papers for the learner, by arXiv id, with a reason for each.",
      temperature: 0.3,
    });
    if (!result.ok) return { ok: false, error: result.error };

    const byId = new Map(papers.map((p) => [p.id, p] as const));
    const seen = new Set<string>();
    const picks: Array<{ paper: Paper; why_read: string }> = [];
    for (const pick of result.data.picks) {
      const id = parseArxivId(pick.id);
      if (!id || seen.has(id)) continue;
      const paper = byId.get(id);
      if (!paper) continue;
      seen.add(id);
      picks.push({ paper, why_read: pick.why_read });
    }
    return { ok: true, picks };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "The AI ranking failed." };
  }
}
