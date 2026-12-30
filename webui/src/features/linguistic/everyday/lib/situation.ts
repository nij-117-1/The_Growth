/** The set of language for one place: its schema and the instructions that produce it. */
import { z } from "zod";

const line = z.object({
  text: z.string().trim().min(1).max(200).describe("In the target language, in its usual script."),
  reading: z
    .string()
    .trim()
    .max(300)
    .describe("Romanized pronunciation when the script is not Latin, otherwise an empty string."),
  meaning: z.string().trim().min(1).max(300).describe("In the native language."),
});
export type SituationLine = z.infer<typeof line>;

// Optional, so sets saved before this field existed still load. A reply without an answer is valid.
const reply = line.extend({
  answer: line
    .optional()
    .describe("What the learner can say back to this reply, with its meaning. Leave out when nothing needs saying back."),
});
export type SituationReply = z.infer<typeof reply>;

// The limits are wider than the counts asked for, so one item more or less does not fail the call.
export const SituationSchema = z.object({
  words: z.array(line).min(6).max(12).describe("8 to 10 useful words for this place."),
  phrases: z.array(line).min(5).max(10).describe("6 to 8 short phrases the learner says."),
  replies: z.array(reply).min(3).max(6).describe("4 to 5 things the learner is likely to hear back, each with an answer to say back."),
  signs: z.array(line).min(2).max(5).describe("3 to 4 signs or labels seen there."),
  tip: z.string().trim().min(1).max(600).describe("One tip on manners at this place, in the native language."),
});
export type Situation = z.infer<typeof SituationSchema>;

export const situationInstructions = `You prepare a learner for one real place in daily life.
- Choose what a person really says, hears and reads there, most useful first.
- Keep the language at the CEFR level given. At A1 and A2 keep every line short.
- Use polite everyday forms that are safe with strangers.
- Replies are lines said to the learner by staff or other people, not by the learner. For each reply, give the short answer the learner can say back in the answer field.
- Do not repeat an item, and give every item a different meaning.`;
