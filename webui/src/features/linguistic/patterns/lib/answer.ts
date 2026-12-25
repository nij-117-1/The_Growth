/**
 * Compares a typed sentence with the accepted answers. Punctuation, width, capital letters and
 * extra spaces are ignored. Scripts written without spaces ignore spaces altogether. A romanized
 * reading is also accepted, without accent marks, for learners who cannot type the script yet.
 */
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;

export function normalizeAnswer(text: string): string {
  const clean = text
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/['’]/g, "")
    .replace(/[\p{P}\p{S}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  return UNSPACED.test(clean) ? clean.replace(/ /g, "") : clean;
}

const romanKey = (text: string) => normalizeAnswer(text.normalize("NFD").replace(/\p{M}/gu, "")).replace(/ /g, "");

export function matchesAnswer(typed: string, accepted: readonly string[], reading = ""): boolean {
  const attempt = normalizeAnswer(typed);
  if (!attempt) return false;
  if (accepted.some((answer) => normalizeAnswer(answer) === attempt)) return true;
  return /^[\p{Script=Latin}\p{M} ]+$/u.test(attempt) && reading !== "" && romanKey(reading) === romanKey(attempt);
}
