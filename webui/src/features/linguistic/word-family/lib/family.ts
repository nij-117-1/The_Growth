/** Schemas, prompt and pure helpers for Word Family. */
import { z } from "zod";

export const WORD_MAX = 80;

export const FamilyFormSchema = z.object({
  word: z.string().trim().min(1, "Enter a word").max(WORD_MAX, `Use ${WORD_MAX} characters or fewer`),
});
export type FamilyForm = z.infer<typeof FamilyFormSchema>;

const short = z.string().min(1).max(400);
const entry = { word: z.string().min(1).max(200), reading: z.string().max(200), meaning: short };
const certainty = z.enum(["established", "uncertain"]);

export const familySchema = z.object({
  ...entry,
  root: z.object({
    form: z.string().max(200),
    reading: z.string().max(200),
    meaning: z.string().max(400),
    explanation: short,
    certainty,
  }),
  related: z.array(z.object({ ...entry, connection: short, certainty })).max(8),
  lookalikes: z.array(z.object({ ...entry, difference: short })).max(5),
});
export type WordFamily = z.infer<typeof familySchema>;

export const FamilyOutcomeSchema = z.object({
  query: z.string(),
  target: z.string(),
  native: z.string(),
  family: familySchema,
});
export type FamilyOutcome = z.infer<typeof FamilyOutcomeSchema>;

export const FAMILY_INSTRUCTIONS = `You help a language learner unlock several words from one.
- "Word" may be typed in the target language, romanized, or in the native language. word is the matching target-language word in its usual script.
- root: the shared root, stem, character or element, and how it builds the meaning. Leave form empty if the word has no useful root, and say so in explanation.
- related: up to 8 common words that share the root, most useful for this CEFR level first. connection says how each is linked.
- lookalikes: words that look or sound alike but are not related in this way, and how to tell them apart. Leave empty if there are none worth knowing.
- Set certainty to "uncertain" when an origin or connection is disputed, a folk explanation, or you are not sure, and say so in the text. Never invent an etymology or a word.
- reading is the romanization, or an empty string if the target language uses the Latin script.
- Write meaning, explanation, connection and difference in the native language, in plain text with no Markdown.`;

export function familyToMarkdown({ family }: FamilyOutcome): string {
  const name = (item: { word: string; reading: string; meaning: string }) =>
    `**${item.word}**${item.reading ? ` (${item.reading})` : ""}: ${item.meaning}`;
  return [
    `# ${family.word}`,
    name(family),
    "## Root",
    [family.root.form, family.root.meaning, family.root.explanation].filter(Boolean).join(". "),
    "## Related words",
    family.related.map((item) => `- ${name(item)}. ${item.connection}${item.certainty === "uncertain" ? " (uncertain)" : ""}`).join("\n"),
    "## Do not confuse",
    family.lookalikes.map((item) => `- ${name(item)}. ${item.difference}`).join("\n"),
    "AI-generated. Check origins in a dictionary.",
  ].join("\n\n");
}
