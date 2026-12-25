/** What each tester remembers after a wrong answer. Pure. */
import type { NewMistake } from "../../memory/types";
import type { ChallengeFeedback, ChallengeResult, FibQuestion, McqQuestion } from "../types";
import { fillBlank, isExactAnswer } from "./text";

const ACTIVITY = "language-tester";
const clip = (text: string) => text.trim().slice(0, 500);

export function mcqMistakes(questions: readonly McqQuestion[], answers: Record<string, string>): NewMistake[] {
  return questions.flatMap((question, index) => {
    const options: Record<string, string> = question.options;
    const chosen = answers[index];
    const right = clip(options[question.correct] ?? "");
    if (chosen === undefined || chosen === question.correct || !right) return [];
    return [{ wrong: clip(options[chosen] ?? ""), right, note: clip(question.explanation || question.text), activity: ACTIVITY }];
  });
}

/** Whole sentences, so the word comes back with its context. */
export function fibMistake(question: FibQuestion, answer: string): NewMistake {
  return {
    wrong: clip(fillBlank(question.sentence, answer)),
    right: clip(fillBlank(question.sentence, question.correct_word)),
    note: clip(question.context_clue),
    activity: ACTIVITY,
  };
}

/** Only target-language text is saved as the correct form. */
export function challengeMistake(
  result: Pick<ChallengeResult, "test_type" | "source_text" | "correct_reference">,
  attempt: string,
  feedback: ChallengeFeedback,
): NewMistake | null {
  if (feedback.verdict === "correct") return null;
  const toTarget = result.test_type === "translate_to_target";
  // When reading the target language, small slips in the native wording are not worth keeping.
  if (!toTarget && feedback.verdict !== "incorrect") return null;
  const right = clip(toTarget ? (feedback.corrected_version ?? result.correct_reference) : result.source_text);
  if (!right || isExactAnswer(attempt, right)) return null;
  return {
    wrong: clip(attempt),
    right,
    note: clip(toTarget ? result.source_text : result.correct_reference),
    activity: ACTIVITY,
  };
}
