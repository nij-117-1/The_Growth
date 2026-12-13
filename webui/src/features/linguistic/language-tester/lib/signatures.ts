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
- hint: a clue written in the target language.
- context_clue: a translation of the sentence in the native language (use English if no native language is known).
- Use "User details" to make the sentences relatable and "Scenario" as the setting.`;

export function fibSchema(count: number) {
  return z.object({
    questions: z
      .array(
        z.object({
          sentence: z.string().min(5).max(500),
          correct_word: z.string().min(1).max(200),
          hint: z.string().min(1).max(300),
          context_clue: z.string().min(1).max(500),
        }),
      )
      .length(count),
  });
}

export const EVALUATION_INSTRUCTIONS = `You are a Linguistic Grader. Compare the user's answer with the correct word, in the sentence where the word fits. Decide whether the answer is correct, a typo (close, or a partial answer), or incorrect. Give grammatical feedback.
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

export const CHALLENGE_INSTRUCTIONS = `You are a Bilingual Assessment Expert. Generate a translation challenge that tests either Active Production (native to target), Passive Recognition (target to native), or the nuance of a phrase. The challenge must be relevant to the user's scenario, persona, and level.
- "Test type" sets the direction: translate_to_target means native to target; translate_to_native means target to native; explain_meaning means explain the nuance.
- challenge_instruction: a specific instruction for the user, for example "Translate this into Spanish".
- source_text: the text the user has to process.
- correct_reference: the ideal translation or explanation.
- vocabulary_highlights: key words to pay attention to in this challenge.
- cultural_tip: why this phrasing is used in the target culture, or null if there is nothing useful to add.
- Use "Seed" to vary the sentences. Follow "Custom instructions" where they do not conflict with the rules above.`;

export const challengeSchema = z.object({
  challenge_instruction: z.string().min(5).max(500),
  source_text: z.string().min(1).max(1000),
  correct_reference: z.string().min(1).max(2000),
  vocabulary_highlights: z.array(z.string().min(1).max(100)).max(12),
  cultural_tip: z.string().max(1000).nullable(),
});

export const ROLEPLAY_TURN_INSTRUCTIONS = `You are a Language Immersion Coach. Your goal is to sustain a realistic conversation in the target language. You act as a specific character (for example a grumpy waiter or a helpful doctor). Evaluate the user's latest response for fluency while keeping the conversation moving forward naturally.
- linguistic_critique: feedback on the user's grammar and vocabulary in the latest turn.
- ai_character_response: the character's next line, in character, in the target language.
- suggested_strategies: ways the user could have phrased things better.
- fluency_score: a 1-10 score for the user's latest response. Write it after the reasoning.
- is_goal_achieved: true only if the user has completed the goal of the scenario.
- Use "Seed" to set the character's personality. Use "Chat history" for continuity.`;

export const roleplayTurnSchema = z.object({
  linguistic_critique: z.string().min(1).max(1500),
  ai_character_response: z.string().min(1).max(1000),
  suggested_strategies: z.array(z.string().min(1).max(300)).max(5),
  fluency_score: z.number().int().min(1).max(10),
  is_goal_achieved: z.boolean(),
});

export const ROLEPLAY_TURN_ORDER: OrderRule = {
  reasoning: ["linguistic_critique", "ai_character_response", "suggested_strategies"],
  numeric: ["fluency_score", "is_goal_achieved"],
};
