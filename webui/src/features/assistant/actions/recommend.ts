"use server";

import { z } from "zod";
import { runStructured } from "@/features/ai/lib/structured";
import { getLlmForCurrentUser, type ResolvedAi } from "@/features/ai/lib/llm";
import { hasAdminRole } from "@/features/auth/lib/policy";
import { suggestsDanger } from "@/features/gym/feel/lib/safety";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getPages } from "@/features/masteradmin/admin/actions/page-actions";
import { UserFacingError, type ActionResult } from "@/lib/action-result";
import { buildCatalogue, type CataloguePage } from "../lib/catalogue";
import { rankByEmbedding } from "../lib/embeddings";
import { rankBySimilarity } from "../lib/similarity";
import type { Recommendation } from "../types";

const querySchema = z.string().trim().min(3, "Say a little more about what you need.").max(500, "Keep it under 500 characters.");

const INSTRUCTIONS = `You help a person find the right page in a personal growth app.
You get their request and up to five candidate pages found by similarity search.
- Pick only candidates that really help, best first, at most three. Pick none if none fits.
- "why" is one short sentence, addressed to the person, saying how that page helps with their request. Claim only what the candidate's description says.
- If the request is too vague to choose well, put one short question in "question". Otherwise leave it empty.
- Answer in the language of the request.`;

const resultSchema = z.object({
  reasoning: z.string().describe("What the person needs and which candidates fit."),
  picks: z.array(z.object({ candidate: z.enum(["1", "2", "3", "4", "5"]), why: z.string() })).max(3),
  question: z.string(),
});

const toPick = (page: CataloguePage, why = page.description) => ({ title: page.title, href: page.href, area: page.area, why });

export async function recommendPages(input: string): Promise<ActionResult<Recommendation>> {
  const identity = await validateIdentity();
  const parsed = querySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check your request." };
  const query = parsed.data;

  // Someone in danger gets help lines at once, and their words are not sent to a model.
  if (suggestsDanger(query)) return { ok: true, data: { picks: [], question: "", byAi: false, notice: "", urgent: true } };

  try {
    const isAdmin = hasAdminRole(identity.groups);
    const stored = await getPages();
    const pages = stored
      .filter((page) => isAdmin || !page.tags?.includes("admin"))
      .map(({ title, href, description, tags }) => ({
        title,
        href: /^(\/|https?:)/.test(href) ? href : `/${href}`,
        description: description ?? "",
        tags,
      }));
    const catalogue = buildCatalogue(isAdmin, pages);

    let llm: ResolvedAi | null = null;
    let notice = "";
    try {
      llm = await getLlmForCurrentUser({ tier: "light" });
    } catch (error) {
      if (!(error instanceof UserFacingError)) throw error;
      notice = error.message;
    }

    const candidates = (llm && (await rankByEmbedding(llm.client, catalogue, query))) || rankBySimilarity(catalogue, query);
    const fallback = (why: string): ActionResult<Recommendation> => ({
      ok: true,
      data: { picks: candidates.slice(0, 3).map((page) => toPick(page)), question: "", byAi: false, notice: why, urgent: false },
    });
    if (!llm || candidates.length === 0) return fallback(notice);

    const result = await runStructured({
      client: llm.client,
      modelName: llm.modelName,
      instructions: INSTRUCTIONS,
      sections: [
        { label: "Request", value: query },
        {
          label: "Candidates",
          value: candidates.map((page, i) => `${i + 1}. ${page.title} (${page.area}): ${page.description}`).join("\n"),
        },
      ],
      schema: resultSchema,
      toolName: "suggest_pages",
      toolDescription: "Suggest the pages that fit the request.",
      temperature: 0.2,
    });
    if (!result.ok) return fallback("The AI could not answer, so these are the closest matches.");

    // The model only returns candidate numbers, so it cannot invent a link.
    const picks = new Map<string, ReturnType<typeof toPick>>();
    for (const { candidate, why } of result.data.picks) {
      const page = candidates[Number(candidate) - 1];
      if (page) picks.set(page.href, toPick(page, why));
    }
    return { ok: true, data: { picks: [...picks.values()], question: result.data.question.trim(), byAi: true, notice: "", urgent: false } };
  } catch (error) {
    console.error("[assistant] recommendation failed:", error);
    return { ok: false, error: "Suggestions could not be loaded. Try again, or use search." };
  }
}
