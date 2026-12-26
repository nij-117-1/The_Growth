/**
 * Optional meaning-based ranking. Used only when ASSISTANT_EMBEDDING_MODEL is set, and sent to the
 * same endpoint as the user's light model. Page vectors are kept in memory per endpoint.
 */
import "server-only";
import { createHash } from "node:crypto";
import type OpenAI from "openai";
import type { CataloguePage } from "./catalogue";
import { cosine } from "./similarity";

const cache = new Map<string, number[][]>();
const MAX_CACHED = 20;
const BATCH = 100;

async function embed(client: OpenAI, model: string, input: string[]): Promise<number[][]> {
  const vectors: number[][] = [];
  for (let i = 0; i < input.length; i += BATCH) {
    const response = await client.embeddings.create({ model, input: input.slice(i, i + BATCH) });
    vectors.push(...response.data.map((item) => item.embedding));
  }
  return vectors;
}

/** Null when embeddings are not configured or the endpoint refuses, so the caller uses word matching. */
export async function rankByEmbedding(
  client: OpenAI,
  pages: CataloguePage[],
  query: string,
  limit = 5,
): Promise<CataloguePage[] | null> {
  const model = process.env.ASSISTANT_EMBEDDING_MODEL?.trim();
  if (!model) return null;
  try {
    const texts = pages.map((page) => `${page.title}. ${page.description} ${page.keywords}`);
    const key = createHash("sha256").update(JSON.stringify([client.baseURL, model, texts])).digest("hex");
    let vectors = cache.get(key);
    if (!vectors) {
      vectors = await embed(client, model, texts);
      if (cache.size >= MAX_CACHED) cache.clear();
      cache.set(key, vectors);
    }
    const [wanted] = await embed(client, model, [query]);
    return pages
      .map((page, i) => ({ page, score: cosine(wanted, vectors[i]) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((item) => item.page);
  } catch (error) {
    console.error("[assistant] embeddings failed, using word matching:", error);
    return null;
  }
}
