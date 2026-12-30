/** The pencil-and-paper sheet: split an intercept into symbols and fill in the letters the solver chooses. Pure. */

/** Words of symbols, or null when the text is not one a letter-for-symbol sheet helps with (several lines). */
export function symbolsOf(text: string): string[][] | null {
  const value = text.trim().toUpperCase();
  if (!value || value.includes("\n")) return null;
  // Morse, letter numbers and grid pairs separate words with " / ". Plain letters separate them with spaces.
  if (/^[.\- /]+$/.test(value)) return value.split(" / ").map((word) => word.split(" "));
  if (/^\d+([- ]\d+)*( \/ \d+([- ]\d+)*)*$/.test(value)) return value.split(" / ").map((word) => word.split(/[- ]/));
  return value.split(" ").map((word) => [...word]);
}

/** Each symbol once, in order of first appearance. Punctuation is never a blank. */
export const distinctSymbols = (words: string[][]): string[] => [...new Set(words.flat())].filter(isBlank);

export const isBlank = (symbol: string) => /^([A-Z]|\d+|[.-]+)$/.test(symbol);

/** The message as filled so far, with "_" for each symbol that has no letter yet. */
export const readSheet = (words: string[][], key: Record<string, string>): string =>
  words.map((word) => word.map((symbol) => (isBlank(symbol) ? key[symbol] || "_" : symbol)).join("")).join(" ");
