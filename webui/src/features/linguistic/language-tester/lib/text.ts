/** Pure text helpers for the Language Tester. Safe on the server and in the browser. */

/** Removes Markdown marks from text that is shown as plain text. Blanks ("____") are kept. */
export function plain(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .trim();
}

function normalizeAnswer(text: string): string {
  return text
    .normalize("NFC")
    .toLocaleLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, " ")
    .replace(/^[\p{P}\s]+|[\p{P}\s]+$/gu, "");
}

/** Same word apart from case, spacing, and outer punctuation. Accents still matter. */
export function isExactAnswer(answer: string, correct: string): boolean {
  const expected = normalizeAnswer(correct);
  return expected !== "" && normalizeAnswer(answer) === expected;
}

/** The sentence with its blank filled in. */
export function fillBlank(sentence: string, word: string): string {
  return sentence.replace(/_{3,}/, () => word);
}
