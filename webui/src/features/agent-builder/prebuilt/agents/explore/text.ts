/** Size caps and date text for the explore agents' tools. Pure. */

export function clip(text: string, max: number): string {
  const clean = text.trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
}

/** A short passage around the first query word found in the text, or the start of the text. */
export function snippet(text: string, terms: readonly string[], size = 300): string {
  const flat = text.replace(/\s+/g, " ").trim();
  const lower = flat.toLowerCase();
  const hits = terms.map((term) => lower.indexOf(term.toLowerCase())).filter((at) => at >= 0);
  const start = hits.length ? Math.max(0, Math.min(...hits) - Math.floor(size / 3)) : 0;
  const end = start + size;
  return `${start > 0 ? "…" : ""}${flat.slice(start, end)}${end < flat.length ? "…" : ""}`;
}

/** Page texts from `from` to `to`, capped per page, per call and in total. */
export function slicePages(
  pages: readonly string[],
  from: number,
  to: number,
  limits = { pages: 5, perPage: 4000, total: 16_000 },
): { page: number; text: string }[] {
  const out: { page: number; text: string }[] = [];
  const last = Math.min(Math.max(to, from), from + limits.pages - 1, pages.length);
  let left = limits.total;
  for (let page = from; page <= last && left > 0; page++) {
    const text = clip(pages[page - 1] ?? "", Math.min(limits.perPage, left));
    left -= text.length;
    out.push({ page, text });
  }
  return out;
}
