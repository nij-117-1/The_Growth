/** Markdown for Copy and Download: a study sheet with the answers kept apart from the questions. */
import type { AssessmentResult, ChallengeResult, FibResult } from "../types";
import { directionLabel } from "./options";

export function assessmentMarkdown(result: AssessmentResult): string {
  const questions = result.questions.map((q, i) => {
    const options = (["A", "B", "C", "D"] as const).map((l) => `- ${l}. ${q.options[l]}`).join("\n");
    return `### ${i + 1}. ${q.text}\n\n${options}`;
  });
  const key = result.questions.map((q, i) => `${i + 1}. **${q.correct}**. ${q.explanation}`);
  return [`# ${result.assessment_title || "Multiple-choice test"}`, ...questions, "## Answer key", key.join("\n")].join("\n\n") + "\n";
}

export function fibMarkdown(result: FibResult): string {
  const questions = result.questions.map((q, i) => `${i + 1}. ${q.sentence}${q.context_clue ? ` (${q.context_clue})` : ""}`);
  const key = result.questions.map((q, i) => `${i + 1}. **${q.correct_word}**`);
  return ["# Fill in the blank", questions.join("\n"), "## Answer key", key.join("\n")].join("\n\n") + "\n";
}

export function challengeMarkdown(result: ChallengeResult): string {
  const attempt = result.progress?.attempt.trim();
  const feedback = result.progress?.feedback;
  return (
    [
      "# Translation challenge",
      `**${directionLabel(result.test_type, result.pair)}**`,
      result.challenge_instruction,
      `> ${result.source_text.replace(/\n/g, "\n> ")}`,
      attempt && `## My attempt\n\n${attempt}`,
      feedback && `## Feedback\n\n${feedback.feedback}`,
      `## Reference answer\n\n${result.correct_reference}`,
      result.vocabulary_highlights.length && `## Vocabulary\n\n${result.vocabulary_highlights.map((w) => `- ${w}`).join("\n")}`,
      result.cultural_tip && `## Cultural tip\n\n${result.cultural_tip}`,
    ]
      .filter(Boolean)
      .join("\n\n") + "\n"
  );
}
