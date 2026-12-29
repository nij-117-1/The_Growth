// src/features/learning/arxiv/lib/sections.ts
/**
 * Splits paper text into chunks and picks the ones that fit the model budget for a question.
 * Short papers go in whole. Long papers keep the opening plus the chunks that best match
 * the question's words. Pure, so it runs in plain Node tests.
 */

export interface Chunk {
  heading: string;
  text: string;
}

const MAX_CHUNK_CHARS = 3000;

/** Splits on "## " headings, then splits any long section on paragraph breaks. */
export function splitIntoChunks(text: string, maxChars: number = MAX_CHUNK_CHARS): Chunk[] {
  const chunks: Chunk[] = [];
  let heading = "Start";
  let buffer: string[] = [];

  const flush = () => {
    const body = buffer.join("\n").trim();
    buffer = [];
    if (!body) return;
    let current = "";
    // Paragraphs are often separated by a single newline (see html-text.ts), so split on any line break.
    for (const para of body.split(/\n+/)) {
      if (current && current.length + para.length + 2 > maxChars) {
        chunks.push({ heading, text: current });
        current = "";
      }
      current = current ? `${current}\n\n${para}` : para;
    }
    if (current) chunks.push({ heading, text: current });
  };

  for (const line of text.split("\n")) {
    const match = /^##\s+(.*)$/.exec(line);
    if (match) {
      flush();
      heading = match[1].trim() || heading;
    } else {
      buffer.push(line);
    }
  }
  flush();
  return chunks;
}

const STOP = new Set("the and for are but not you with this that from what how why does did can could would should about paper which who when where into than then them they their there these those have has had was were been being its our your any all".split(" "));

function words(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9][a-z0-9-]{2,}/g) ?? []).filter((w) => !STOP.has(w));
}

export interface PickedContext {
  /** The text to send, with a heading line before each chunk. */
  text: string;
  /** Chunks left out because of the budget. */
  omitted: number;
  total: number;
}

function render(chunks: readonly Chunk[]): string {
  return chunks.map((c) => `### ${c.heading}\n${c.text}`).join("\n\n");
}

function sizeOf(chunk: Chunk): number {
  return chunk.text.length + chunk.heading.length + 6;
}

export function pickContext(chunks: readonly Chunk[], question: string, budgetChars: number): PickedContext {
  const total = chunks.reduce((n, c) => n + sizeOf(c), 0);
  if (total <= budgetChars) return { text: render(chunks), omitted: 0, total: chunks.length };

  const q = new Set(words(question));
  const scored = chunks.map((chunk, index) => {
    const body = new Set(words(chunk.text));
    const head = new Set(words(chunk.heading));
    let score = 0;
    for (const w of q) {
      if (body.has(w)) score += 1;
      if (head.has(w)) score += 3;
    }
    return { index, score };
  });

  const chosen = new Set<number>();
  let used = 0;
  const take = (index: number): void => {
    if (chosen.has(index) || used + sizeOf(chunks[index]) > budgetChars) return;
    chosen.add(index);
    used += sizeOf(chunks[index]);
  };

  take(0); // The opening: title block and abstract.
  for (const entry of [...scored].sort((a, b) => b.score - a.score || a.index - b.index)) {
    if (entry.score === 0) break;
    take(entry.index);
  }
  // Nothing matched: fill with the earliest chunks.
  if (chosen.size === 1) for (let i = 1; i < chunks.length; i += 1) take(i);

  const picked = [...chosen].sort((a, b) => a - b).map((i) => chunks[i]);
  return { text: render(picked), omitted: chunks.length - picked.length, total: chunks.length };
}
