"use server";

import { cachedContent } from "../../shared/cache";
import { engineAction, getEnginePair, runEngine } from "../../shared/run";
import {
  CheckInputSchema,
  PatternFormSchema,
  checkOutputSchema,
  patternOutputSchema,
  type CheckInput,
  type CheckVerdict,
  type PatternForm,
  type PatternResult,
} from "../lib/schema";

const INSTRUCTIONS = `You teach one sentence pattern that is very useful in daily life and suits the learner's CEFR level. For beginners choose a simple, polite pattern.
If the learner says what they want to express, choose the pattern for that.
Examples and drills must use only this pattern, with common words. Each drill swaps in a different word.
In answers, list every correct spelling: with the usual script, an all-phonetic spelling if the script has one (for example kana only), and natural variants such as an omitted subject.
Cues must be clear enough that only this pattern fits.`;

/** `fresh` asks for a new pattern instead of the saved one for this topic and level. */
export async function getPatternAction(input: PatternForm, fresh: boolean) {
  return engineAction<PatternResult>("patterns", async () => {
    const { topic } = PatternFormSchema.parse(input);
    const pair = await getEnginePair();
    const data = await cachedContent(
      "linguistic-patterns",
      [pair.targetLanguage, pair.nativeLanguage, pair.level, topic],
      patternOutputSchema,
      () =>
        runEngine(pair, {
          instructions: INSTRUCTIONS,
          sections: [{ label: "What the learner wants to say", value: topic || "Choose a useful everyday pattern" }],
          schema: patternOutputSchema,
          toolName: "teach_sentence_pattern",
          toolDescription: "Return one sentence pattern, examples and substitution drills.",
          temperature: fresh === true ? 0.9 : 0.4,
        }),
      fresh === true,
    );
    return { ...data, target_language: pair.targetLanguage };
  });
}

export async function checkDrillAction(input: CheckInput) {
  return engineAction<CheckVerdict>("patterns", async () => {
    const values = CheckInputSchema.parse(input);
    const pair = await getEnginePair();
    return runEngine(pair, {
      instructions: `Judge a learner's sentence for a substitution drill. It did not match the expected answer exactly. Accept other natural wordings that keep the meaning and use the pattern. A romanized answer is acceptable if it is otherwise right. Do not require punctuation.`,
      sections: [
        { label: "Pattern", value: values.pattern },
        { label: "Cue", value: values.cue },
        { label: "Expected answer", value: values.expected },
        { label: "Learner's sentence", value: values.typed },
      ],
      schema: checkOutputSchema,
      toolName: "judge_sentence",
      toolDescription: "Say whether the sentence is right and correct it.",
      temperature: 0,
      tier: "light",
    });
  });
}
