/** Marks recall. Case, spacing and punctuation do not count against you. Pure. */
export const normalize = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

export interface Mark {
  expected: string;
  typed: string;
  ok: boolean;
}

export interface Score {
  correct: number;
  total: number;
  marks: Mark[];
  /** Typed entries that matched nothing (any-order recall only). */
  extra: string[];
}

const tally = (marks: Mark[], extra: string[] = []): Score => ({
  correct: marks.filter((mark) => mark.ok).length,
  total: marks.length,
  marks,
  extra,
});

/** Any order. Entries are split on commas, new lines or semicolons, or on spaces if there are none of those. */
export function scoreAnyOrder(expected: readonly string[], input: string): Score {
  const parts = (/[,;\n]/.test(input) ? input.split(/[,;\n]/) : input.split(/\s+/)).map((part) => part.trim()).filter(normalize);
  const left = [...parts];
  const marks = expected.map((word) => {
    const at = left.findIndex((part) => normalize(part) === normalize(word));
    const typed = at >= 0 ? left.splice(at, 1)[0] : "";
    return { expected: word, typed, ok: at >= 0 };
  });
  return tally(marks, left);
}

/** Position by position. */
export function scoreInOrder(expected: readonly string[], typed: readonly string[]): Score {
  return tally(
    expected.map((item, i) => {
      const answer = (typed[i] ?? "").trim();
      return { expected: item, typed: answer, ok: normalize(answer) === normalize(item) };
    }),
  );
}

/** Each digit counts in its own position. */
export const scoreDigits = (expected: string, input: string): Score => scoreInOrder([...expected], [...input.replace(/\D/g, "")]);
