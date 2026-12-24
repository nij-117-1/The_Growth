// src/features/linguistic/sentence-of-the-day/lib/recall.ts
/**
 * Checks a sentence typed from memory against the original, in the browser. Punctuation and
 * capital letters are ignored. Accents count, because they are part of the spelling.
 * Words are matched in order (longest common subsequence), so one missing word does not
 * mark the rest of the sentence wrong.
 */
export interface RecallWord {
  text: string;
  matched: boolean;
}

export interface RecallCheck {
  words: RecallWord[];
  matched: number;
  total: number;
  /** Every word present, in order, with nothing extra. */
  exact: boolean;
}

/** Intl.Segmenter also splits languages written without spaces (Japanese, Chinese, Thai). */
function splitWords(text: string): string[] {
  const segmenter = new Intl.Segmenter(undefined, { granularity: "word" });
  return Array.from(segmenter.segment(text.normalize("NFC")))
    .filter((part) => part.isWordLike)
    .map((part) => part.segment);
}

export function checkRecall(original: string, attempt: string): RecallCheck {
  const target = splitWords(original);
  const typed = splitWords(attempt).map((word) => word.toLocaleLowerCase());
  const keys = target.map((word) => word.toLocaleLowerCase());

  // lengths[i][j] = longest common subsequence of keys[i..] and typed[j..].
  const lengths = Array.from({ length: keys.length + 1 }, () =>
    new Array<number>(typed.length + 1).fill(0)
  );
  for (let i = keys.length - 1; i >= 0; i--) {
    for (let j = typed.length - 1; j >= 0; j--) {
      lengths[i][j] =
        keys[i] === typed[j] ? lengths[i + 1][j + 1] + 1 : Math.max(lengths[i + 1][j], lengths[i][j + 1]);
    }
  }

  const words = target.map((text) => ({ text, matched: false }));
  for (let i = 0, j = 0; i < keys.length && j < typed.length; ) {
    if (keys[i] === typed[j]) {
      words[i].matched = true;
      i++;
      j++;
    } else if (lengths[i + 1][j] >= lengths[i][j + 1]) i++;
    else j++;
  }

  const matched = lengths[0][0];
  return {
    words,
    matched,
    total: keys.length,
    exact: keys.length > 0 && matched === keys.length && typed.length === keys.length,
  };
}
