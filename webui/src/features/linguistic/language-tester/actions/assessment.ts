/** Server Action that generates a personalised multiple-choice test for the learner's saved language pair. */
"use server";

import { newSeed } from "@/lib/seed";
import { getChosenLanguagePairForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";
import { choiceText } from "@/lib/random-choice";
import { asResult, generateTester } from "../lib/generate";
import { parseOrThrow } from "../lib/input";
import { ASSESSMENT_INSTRUCTIONS, assessmentSchema } from "../lib/signatures";
import { plain } from "../lib/text";
import { AssessmentFormSchema, type ActionResult, type AssessmentFormValues, type AssessmentResult, type McqQuestion } from "../types";

const LETTERS = ["A", "B", "C", "D"] as const;

/** Models favour some letters for the right answer, so the options are shuffled here. */
function shuffleOptions(question: McqQuestion): McqQuestion {
  const order = [...LETTERS];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const [a, b, c, d] = order.map((letter) => plain(question.options[letter]));
  return {
    ...question,
    text: plain(question.text),
    options: { A: a, B: b, C: c, D: d },
    correct: LETTERS[order.findIndex((letter) => letter === question.correct)],
  };
}

export async function assessmentGenerateAction(input: AssessmentFormValues): Promise<ActionResult<AssessmentResult>> {
  return asResult(async () => {
    const form = parseOrThrow(AssessmentFormSchema, input, "Check the form and try again.");
    // The languages come from the learner's saved pair, never from the browser.
    const pair = await getChosenLanguagePairForCurrentUser();
    const seed = newSeed("assessment");

    const data = await generateTester({
      instructions: ASSESSMENT_INSTRUCTIONS,
      sections: [
        { label: "Target language", value: pair.targetLanguage },
        { label: "Native language", value: pair.nativeLanguage },
        { label: "CEFR level", value: form.level },
        { label: "Number of questions", value: String(form.num_questions) },
        { label: "Scenario", value: choiceText(form.scenario, "Random: choose a realistic everyday scenario.") },
        { label: "User details", value: choiceText(form.user_details, "Random: choose a plausible persona.") },
        { label: "Learner's goal", value: pair.goal },
        { label: "Seed", value: seed },
        { label: "Custom instructions", value: form.custom_instructions },
      ],
      schema: assessmentSchema(form.num_questions),
      tier: "light",
      toolName: "write_assessment",
      toolDescription: "Return the assessment title, the level rationale, and the MCQ questions.",
      temperature: 0.8,
    });

    return {
      ...data,
      assessment_title: plain(data.assessment_title),
      questions: data.questions.map(shuffleOptions),
      id: seed,
      pair: { native: pair.nativeLanguage, target: pair.targetLanguage },
      level: form.level,
    };
  });
}
