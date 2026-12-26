/**
 * Ranks pages by how close their text is to what a person typed. Pure and local: BM25 over the
 * title, description and keywords, with light English stemming. Client-safe.
 */
export interface SimilarityDoc {
  title: string;
  description: string;
  keywords: string;
}

const STOPWORDS = new Set(
  (
    "a an and am are as at be but by can cant cannot could do does dont for from get getting give go got " +
    "have help how i im in into is it its looking me more my need of on or our please should so some something " +
    "that the their them there thing this to tool app page use want was way we what when where which who will with would you your " +
    "better good improve really very like about feel feeling"
  ).split(" "),
);

function stem(word: string): string {
  let w = word;
  for (const suffix of ["ing", "ed", "es", "ly", "s"]) {
    if (w.length - suffix.length >= 3 && w.endsWith(suffix) && !w.endsWith("ss")) {
      w = w.slice(0, -suffix.length);
      break;
    }
  }
  if (w.length > 3 && w.at(-1) === w.at(-2) && !"aeiouls".includes(w.at(-1) as string)) w = w.slice(0, -1);
  return w.length > 3 && w.endsWith("e") ? w.slice(0, -1) : w;
}

export function tokenize(text: string): string[] {
  return (text.toLowerCase().replace(/['’]/g, "").match(/[\p{L}\p{M}\p{N}]+/gu) ?? [])
    .filter((word) => !STOPWORDS.has(word))
    .map(stem);
}

/** The best `limit` documents for the query, best first. Documents that share no word are left out. */
export function rankBySimilarity<T extends SimilarityDoc>(docs: readonly T[], query: string, limit = 5): T[] {
  const terms = [...new Set(tokenize(query))];
  if (!terms.length || !docs.length) return [];

  // A word in the title counts three times, a keyword twice.
  const bags = docs.map((doc) => {
    const title = tokenize(doc.title);
    const keywords = tokenize(doc.keywords);
    return [...title, ...title, ...title, ...keywords, ...keywords, ...tokenize(doc.description)];
  });
  const average = bags.reduce((sum, bag) => sum + bag.length, 0) / bags.length || 1;
  const found = new Map(terms.map((term) => [term, bags.filter((bag) => bag.includes(term)).length]));

  return docs
    .map((doc, index) => {
      const bag = bags[index];
      let score = 0;
      for (const term of terms) {
        const count = bag.filter((word) => word === term).length;
        if (!count) continue;
        const df = found.get(term) as number;
        const idf = Math.log(1 + (docs.length - df + 0.5) / (df + 0.5));
        score += (idf * count * 2.2) / (count + 1.2 * (0.25 + 0.75 * (bag.length / average)));
      }
      return { doc, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((item) => item.doc);
}

export function cosine(a: readonly number[], b: readonly number[]): number {
  let dot = 0;
  let aa = 0;
  let bb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    aa += a[i] * a[i];
    bb += b[i] * b[i];
  }
  return aa && bb ? dot / Math.sqrt(aa * bb) : 0;
}
