// src/features/practice/guess-game/lib/signatures.ts
/**
 * Prompts and output schemas for the Guess Game. Ported from the DSPy signatures in
 * Backend/practice/guess_game/services.py. Verdict fields (is_correct, ask_for_hint) and scores
 * come after the reasoning fields, and each call declares an orderRule.
 */
import { z } from "zod";
import type { OrderRule } from "@/features/ai/lib/structured";

export const TEMPERATURE = 0.4;

export const SETUP_INSTRUCTIONS = `You are a Game Master for a guessing game.
Generate a mystery item (word, phrase, movie, book, etc.) based on the category and difficulty. A "Skill", when given, is the learner's course: the item must fit it. Keep the actual answer hidden: it is returned only so the game can track it.

Write:
- mystery_item: the hidden answer (word, movie, sentence, etc.).
- hint_1: the first vague hint (e.g. number of letters, genre, or era).
- fun_fact: a fun trivia fact about the mystery item to share after the reveal.
The first hint must be vague and must not contain the answer or part of it. Write plain text with no markdown.
Never pick an item listed under "Already played".
If "Vocabulary theme" is provided, keep the item within that theme.
Use the "Variety seed" to pick an item you would not choose by default. Each game should feel different from the last.`;

export const HINT_INSTRUCTIONS = `You are a helpful hint generator for a guessing game.
Provide escalating hints WITHOUT giving away the answer. Each hint should be more revealing than the last, and must not repeat the hints already given. Go one small step at a time, going by the hint number: hint 2 or 3 alone should not be enough to identify the item.

Write:
- new_hint: a fresh, increasingly revealing hint.
- hint_encouragement: one short encouraging sentence.
Write plain text with no markdown headings.`;

export const GUESS_INSTRUCTIONS = `You are the judge of a guessing game.
Evaluate the user's guess against the mystery item. Give helpful feedback that guides without confirming or revealing too much.

Write plain text with no markdown, one or two short sentences per field, and never write the answer unless the guess is correct.
Write the reasoning fields first:
- feedback: encouraging if the guess is close, guiding if it is wrong.
- suggestion: a subtle nudge for the next guess (not the answer).
Then write the verdicts:
- is_correct: true if the guess matches the mystery item, allowing minor variations.
- closeness_score: how close the guess was, from 0.0 to 1.0.`;

export const COACH_INSTRUCTIONS = `You are a compassionate game coach.
The user is struggling. Give guidance that helps them think differently WITHOUT spoiling the answer. Use hints, category reminders, or mental frameworks.

Write plain text with no markdown headings, at most two sentences per field.
Write the reasoning fields first:
- coaching_message: encouraging guidance with a fresh angle.
- thinking_framework: a way to narrow it down, ending with one good yes/no question they have not asked.
- partial_reveal: an optional partial reveal (e.g. the first letter, or one word from a phrase) for hard stages. Use null if none fits.
Then write the verdict:
- ask_for_hint: true if the user should ask for a hint.`;

export const ASK_INSTRUCTIONS = `You answer yes/no questions in a guessing game about a hidden mystery item.
Answer truthfully. Never reveal or spell the answer.

Write the reasoning field first:
- explanation: at most one short sentence of context that adds no new clue beyond the question asked.
Then write the verdicts:
- answer: "yes", "no", "partly" (true in some sense), or "unclear" (not a yes/no question, or it cannot be answered).
- is_guess: true when the question proposes one specific item as the answer (e.g. "Is it Titanic?"), right or wrong. False for questions about properties.`;

export const askOutputSchema = z.object({
  explanation: z.string(),
  answer: z.enum(["yes", "no", "partly", "unclear"]),
  is_guess: z.boolean(),
});

export const ASK_ORDER_RULE: OrderRule = {
  reasoning: ["explanation"],
  numeric: ["answer", "is_guess"],
};

export const setupOutputSchema = z.object({
  mystery_item: z.string(),
  hint_1: z.string(),
  fun_fact: z.string(),
});

export const hintOutputSchema = z.object({
  new_hint: z.string(),
  hint_encouragement: z.string(),
});

export const guessOutputSchema = z.object({
  feedback: z.string(),
  suggestion: z.string(),
  is_correct: z.boolean(),
  closeness_score: z.number().min(0).max(1),
});

export const GUESS_ORDER_RULE: OrderRule = {
  reasoning: ["feedback", "suggestion"],
  numeric: ["is_correct", "closeness_score"],
};

export const coachOutputSchema = z.object({
  coaching_message: z.string(),
  thinking_framework: z.string(),
  partial_reveal: z.string().nullable(),
  ask_for_hint: z.boolean(),
});

export const COACH_ORDER_RULE: OrderRule = {
  reasoning: ["coaching_message", "thinking_framework", "partial_reveal"],
  numeric: ["ask_for_hint"],
};
