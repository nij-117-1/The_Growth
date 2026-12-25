/** Schemas, prompt and pure helpers for the Culture Guide. */
import { z } from "zod";
import { PLACES } from "../../shared/places";

export const TOPIC_MAX = 120;

export const CultureFormSchema = z.object({
  topic: z.string().trim().min(1, "Enter a place or an occasion").max(TOPIC_MAX, `Use ${TOPIC_MAX} characters or fewer`),
});
export type CultureForm = z.infer<typeof CultureFormSchema>;

export const OCCASIONS = [
  "Visiting someone's home",
  "Eating together",
  "Giving and receiving a gift",
  "A wedding",
  "A funeral",
  "New Year",
] as const;
export const SUGGESTIONS: readonly string[] = [...PLACES.map((place) => place.title), ...OCCASIONS];

const short = z.string().min(1).max(400);
const advice = z.object({ action: short, why: short });

export const cultureSchema = z.object({
  summary: z.string().min(1).max(800),
  do_this: z.array(advice).min(2).max(6),
  avoid_this: z.array(advice).min(2).max(6),
  phrases: z
    .array(z.object({ text: short, reading: z.string().max(400), meaning: short, when: short }))
    .min(1)
    .max(6),
  varies: z.string().max(800),
});
export type CultureGuide = z.infer<typeof cultureSchema>;

/** A guide as kept in the browser, with what it was made for. */
export const CultureOutcomeSchema = z.object({
  topic: z.string(),
  target: z.string(),
  native: z.string(),
  guide: cultureSchema,
});
export type CultureOutcome = z.infer<typeof CultureOutcomeSchema>;

export const CULTURE_INSTRUCTIONS = `You are a culture guide for a language learner who will meet people speaking the target language. For the given place or occasion, say what to do, what to avoid, why, and which phrases help.
- Write summary, action, why, meaning, when and varies in the native language, in short plain sentences suited to the CEFR level.
- Give the most useful advice first. Each "why" explains the reason or the value behind it.
- phrases.text is in the target language and its usual script. reading is its romanization, or an empty string if the target language uses the Latin script.
- Customs differ by country, region, generation and person. Do not present a habit as a rule everyone follows. In varies, say where this differs most.
- If a custom or its reason is uncertain or disputed, say so. Do not invent traditions. Avoid stereotypes.
- Plain text only, no Markdown.`;

export function cultureToMarkdown({ topic, guide }: CultureOutcome): string {
  const list = (items: CultureGuide["do_this"]) => items.map((item) => `- **${item.action}**: ${item.why}`).join("\n");
  return [
    `# Culture guide: ${topic}`,
    guide.summary,
    "## Do",
    list(guide.do_this),
    "## Avoid",
    list(guide.avoid_this),
    "## Useful phrases",
    guide.phrases.map((p) => `- **${p.text}**${p.reading ? ` (${p.reading})` : ""}: ${p.meaning}. ${p.when}`).join("\n"),
    "## It varies",
    guide.varies,
    "AI-generated. Customs vary by region and person.",
  ].join("\n\n");
}
