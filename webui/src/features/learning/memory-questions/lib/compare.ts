/**
 * Pure, lenient comparison of a typed quiz answer with the stored one. It only suggests
 * "knew" or "missed"; the learner always makes the final call.
 */
export type AnswerSuggestion = "knew" | "missed";

const ARTICLES = new Set(["a", "an", "the"]);
const NEGATIONS = new Set(["no", "not", "never", "cannot", "without"]);
/** From this many words, a few missing ones are tolerated. */
const LONG_ANSWER_WORDS = 5;
const LONG_ANSWER_SHARE = 0.8;

/** Lower case, without Markdown, Latin accents, punctuation or articles. */
export function normaliseAnswer(text: string): string {
  const words = text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/n['’]t\b/g, " not")
    .replace(/['’]/g, "")
    // 1,000 is 1000.
    .replace(/(\d),(?=\d{3}\b)/g, "$1")
    // Punctuation becomes a space. Kept: a decimal point, a minus sign, and the # of C#.
    .replace(/(?!(?<=\d)\.(?=\d))(?!(?<![\p{L}\p{N}])-(?=\d))(?!(?<=\p{L})#)\p{P}/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
  // A final "a" is a name, not an article ("vitamin A").
  return words.filter((word, i) => i === words.length - 1 || !ARTICLES.has(word)).join(" ");
}

/** Null when there is nothing to compare, so no suggestion is shown. */
export function suggestGrade(typed: string, correct: string): AnswerSuggestion | null {
  const given = normaliseAnswer(typed);
  const expected = normaliseAnswer(correct);
  if (!given || !expected) return null;
  if (given === expected) return "knew";

  const givenWords = given.split(" ");
  const expectedWords = expected.split(" ");
  const have = new Set(givenWords);
  const negated = (words: string[]) => words.some((word) => NEGATIONS.has(word));
  if (negated(givenWords) !== negated(expectedWords)) return "missed";
  if (expectedWords.some((word) => /\d/.test(word) && !have.has(word))) return "missed";
  // Spacing differences: "e-mail" and "email".
  if (given.replace(/ /g, "") === expected.replace(/ /g, "") && !/\d/.test(expected)) return "knew";

  // A very long reply that happens to hold the words is not a match.
  if (givenWords.length > expectedWords.length * 2 + 3) return "missed";
  const share = expectedWords.filter((word) => have.has(word)).length / expectedWords.length;
  const needed = expectedWords.length >= LONG_ANSWER_WORDS ? LONG_ANSWER_SHARE : 1;
  return share >= needed ? "knew" : "missed";
}
