// src/features/agent-builder/lib/build-prefill.ts
/**
 * Hands one sentence from "My agents" to the Build with AI page (?idea=). Pure, so it is tested in plain Node.
 */

/** The same cap the builder's description box uses. */
export const IDEA_MAX = 2000;

/** A worked example shown on the empty "My agents" page: the job, and what the drafted agent does. */
export const EXAMPLE_AGENT = {
  idea: "A patient maths tutor for teenagers who never just gives the answer",
  title: "Maths tutor for teenagers",
  summary: "Asks what they tried first, gives a hint before the answer, and ends each reply with one question.",
} as const;

/** The idea from a `?idea=` query value: trimmed, whitespace collapsed, capped. Empty when absent or not text. */
export function ideaFromQuery(raw: string | string[] | undefined): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, IDEA_MAX);
}

/** The link that starts the builder with an idea already written in. */
export function buildHref(idea: string): string {
  const clean = ideaFromQuery(idea);
  return clean ? `/agent-builder/setup/build?idea=${encodeURIComponent(clean)}` : "/agent-builder/setup/build";
}
