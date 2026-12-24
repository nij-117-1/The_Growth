/** Pure matching for note search. No filesystem access: runs in the browser and on the server. */

/** The lower-cased words of a query. */
export function searchTerms(query: string): string[] {
  return query.toLowerCase().split(/\s+/).filter(Boolean);
}

/**
 * Whether a note has every word of the query in its path or text. Returns the text
 * around the first match and a rank (lower is better), or null when it does not match.
 */
export function matchNote(path: string, content: string, query: string): { snippet: string; rank: number } | null {
  const terms = searchTerms(query);
  const name = path.replace(/\.md$/i, "").toLowerCase();
  const text = content.toLowerCase();
  if (terms.length === 0 || !terms.every((t) => name.includes(t) || text.includes(t))) return null;

  const phrase = terms.join(" ");
  const phraseAt = text.indexOf(phrase);
  const rank = name.includes(phrase) ? 0 : terms.every((t) => name.includes(t)) ? 1 : phraseAt >= 0 ? 2 : 3;
  const found = terms.map((t) => text.indexOf(t)).filter((i) => i >= 0);
  const at = phraseAt >= 0 ? phraseAt : found.length > 0 ? Math.min(...found) : -1;
  const snippet = at < 0 ? content.slice(0, 120) : content.slice(Math.max(0, at - 60), at + phrase.length + 60);
  return { snippet: snippet.replace(/\s+/g, " ").trim(), rank };
}
