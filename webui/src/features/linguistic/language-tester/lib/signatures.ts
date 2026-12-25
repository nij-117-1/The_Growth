// src/features/linguistic/language-tester/lib/signatures.ts
/**
 * Instructions and output schemas for the Language Tester model calls. Each block ports one
 * DSPy signature from Backend/linguistic/language_tester/services.py: the docstring becomes the
 * instruction and the field descriptions become the rules. Output fields are written in the order
 * the model should reason: reasoning first, then scores and verdicts (see orderRule).
 */
import { z } from "zod";
import type { OrderRule } from "@/features/ai/lib/structured";

const letter = z.enum(["A", "B", "C", "D"]);
const optionText = z.string().min(1).max(500);

export const ASSESSMENT_INSTRUCTIONS = `You are an Adaptive Language Examiner. Generate Multiple Choice Questions (MCQs) to evaluate proficiency in the target language. Scale the vocabulary and grammar complexity strictly according to the CEFR level given.
- Write exactly the number of questions in "Number of questions".
- Each question has four options labelled A, B, C, and D. Exactly one is correct. Make the wrong options plausible.
- Give each question a unique id.
- Write each explanation in the native language and say why the correct option is correct.
- Use "Scenario" and "User details" to personalise the questions.
- Use "Seed" so this set differs from other runs.
- Question text and options are plain text with no Markdown.
- Explanations must not refer to options by letter, because the options are shuffled.
- Follow "Custom instructions" where they do not conflict with the rules above.
- Write level_rationale first: why these questions fit the CEFR level. Then write assessment_title.`;

export function assessmentSchema(count: number) {
  return z.object({
    level_rationale: z.string().min(10).max(1000),
    assessment_title: z.string().min(2).max(200),
    questions: z
      .array(
        z.object({
          id: z.string().min(1).max(40),
          text: z.string().min(5).max(1000),
          options: z.object({ A: optionText, B: optionText, C: optionText, D: optionText }),
          explanation: z.string().min(5).max(1000),
          correct: letter,
        }),
      )
      .length(count),
  });
}

export const FIB_INSTRUCTIONS = `You are a Language Tutor. Generate "Fill in the Blank" sentences. Each sentence has one clear missing part, shown as "____". Tailor the vocabulary to the user's profile and the CEFR level.
- Write exactly the number of sentences in "Number of questions".
- sentence: the sentence in the target language with "____" in place of the missing part.
- correct_word: the missing word or phrase.
- hint: a short clue that must not contain the missing word. At A1 and A2 write it in the native language; from B1 write it in the target language.
- context_clue: a translation of the sentence in the native language (use English if no native language is known).
- Use "User details" to make the sentences relatable and "Scenario" as the setting.
- All fields are plain text with no Markdown.
- Use "Seed" so this set differs from other runs. Follow "Custom instructions" where they do not conflict with the rules above.`;

export function fibSchema(count: number) {
  return z.object({
    questions: z
      .array(
        z.object({
          sentence: z.string().min(5).max(500).regex(/_{3,}/, "The sentence must show the missing part as ____"),
          correct_word: z.string().min(1).max(200),
          hint: z.string().min(1).max(300),
          context_clue: z.string().min(1).max(500),
        }),
      )
      .length(count),
  });
}

export const EVALUATION_INSTRUCTIONS = `You are a Linguistic Grader. Compare the user's answer with the correct word, in the sentence where the word fits. Another word that is equally correct in that sentence counts as correct. Decide whether the answer is correct, a typo (close, or a partial answer), or incorrect. Give grammatical feedback.
- Write feedback and improvement_tip in the native language, simply enough for the CEFR level when one is given.
- Write feedback first: the mistake, or the praise if the answer is right.
- Then improvement_tip: a grammar rule for this specific error, or null if there is no error.
- Then is_correct: true only if the answer is functionally correct.
- Then status: "correct", "typo", or "incorrect".`;

export const evaluationSchema = z.object({
  feedback: z.string().min(1).max(1000),
  improvement_tip: z.string().max(500).nullable(),
  is_correct: z.boolean(),
  status: z.enum(["correct", "typo", "incorrect"]),
});

export const EVALUATION_ORDER: OrderRule = {
  reasoning: ["feedback", "improvement_tip"],
  numeric: ["is_correct", "status"],
};

export const CHALLENGE_INSTRUCTIONS = `You are a Bilingual Assessment Expert. Generate one translation challenge relevant to the user's scenario, persona, and CEFR level.
- "Test type" sets the direction:
  - translate_to_target: source_text is in the native language; correct_reference is in the target language.
  - translate_to_native: source_text is in the target language; correct_reference is in the native language.
  - explain_meaning: source_text is a phrase in the target language; correct_reference explains its meaning and nuance in the native language.
- challenge_instruction: a specific instruction for the user, written in the native language. It must not give away the answer.
- source_text: the text the user has to process, as plain text.
- correct_reference: the ideal translation or explanation.
- vocabulary_highlights: up to 6 key words from source_text to pay attention to, plain text, without their translations.
- cultural_tip: in the native language, why this phrasing is used in the target culture, or null if there is nothing useful to add.
- Use "Seed" to vary the sentences. Follow "Custom instructions" where they do not conflict with the rules above.`;

export const challengeSchema = z.object({
  challenge_instruction: z.string().min(5).max(500),
  source_text: z.string().min(1).max(1000),
  correct_reference: z.string().min(1).max(2000),
  vocabulary_highlights: z.array(z.string().min(1).max(100)).max(12),
  cultural_tip: z.string().max(1000).nullable(),
});

export const CHECK_INSTRUCTIONS = `You are a Bilingual Assessment Expert. Grade the user's attempt at a translation challenge. The reference answer is one good answer, not the only one: accept any answer with the same meaning and natural grammar.
- Write feedback first, in the native language: what works, then what to change and why. Use short Markdown bullet points when there are several issues. Do not use headings.
- corrected_version: the user's own attempt with only the mistakes fixed, or null if nothing needs fixing.
- improvement_tip: one rule to remember, in the native language, or null.
- When a CEFR level is given, explain at that level and point out only what a learner at that level should fix first.
- verdict last: "correct", "close" (right meaning, small errors), or "incorrect".`;

export const checkSchema = z.object({
  feedback: z.string().min(1).max(2000),
  corrected_version: z.string().max(2000).nullable(),
  improvement_tip: z.string().max(500).nullable(),
  verdict: z.enum(["correct", "close", "incorrect"]),
});

export const CHECK_ORDER: OrderRule = {
  reasoning: ["feedback", "corrected_version", "improvement_tip"],
  numeric: ["verdict"],
};
