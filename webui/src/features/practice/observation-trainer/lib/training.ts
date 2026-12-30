/** Pure logic for the trainer: scan lenses, round history, blind spots, second-look tally and coach quick asks. */
import type { CoachMessage, SecondLookMark, TrainResponse } from "../types";

export const LENSES = ["People", "Things", "Words and signs", "Light and colour", "Positions", "Odd or missing"] as const;
export type Lens = (typeof LENSES)[number];

const ROUND_LIMIT = 10;
const prefixOf = (lens: Lens) => `${lens.toLowerCase()}:`;

/** Number of written notes (lines with something besides an empty lens label) and the lenses that have one. */
export function readNotes(text: string): { notes: number; covered: Lens[] } {
  const covered = new Set<Lens>();
  let notes = 0;
  let current: Lens | null = null;
  for (const raw of text.split("\n")) {
    let line = raw.trim();
    const lens = LENSES.find((item) => line.toLowerCase().startsWith(prefixOf(item)));
    if (lens) {
      current = lens;
      line = line.slice(prefixOf(lens).length).trim();
    } else if (!line) {
      current = null;
    }
    if (!line) continue;
    notes += 1;
    if (current) covered.add(current);
  }
  return { notes, covered: LENSES.filter((lens) => covered.has(lens)) };
}

/**
 * Starts a line for the lens. An empty line for it that already exists is reused.
 * Returns the new text and where the cursor belongs.
 */
export function addLensLine(text: string, lens: Lens): { text: string; cursor: number } {
  const label = `${lens}: `;
  const lines = text.split("\n");
  let offset = 0;
  for (const line of lines) {
    if (line.trim().toLowerCase() === prefixOf(lens)) return { text, cursor: offset + line.length };
    offset += line.length + 1;
  }
  const base = text.replace(/\s+$/, "");
  const next = `${base}${base ? "\n" : ""}${label}`;
  return { text: next, cursor: next.length };
}

const categoriesOf = (result: TrainResponse) =>
  [...new Set((result.hidden_details?.missed_items ?? []).map((item) => item.category.trim().toLowerCase()).filter(Boolean))];

/**
 * Carries scores and missed categories into a new result. A re-score replaces the last score. A second go at
 * the same picture replaces its missed categories, so one picture counts as one round for blind spots.
 */
export function addRound(
  previous: TrainResponse | null,
  next: TrainResponse,
  { rescore = false, samePicture = rescore }: { rescore?: boolean; samePicture?: boolean } = {},
): TrainResponse {
  const scores = previous?.history ?? (previous ? [previous.evaluation.score] : []);
  const rounds = previous?.missed_rounds ?? (previous ? [categoriesOf(previous)] : []);
  const keep = <T>(items: T[], replace: boolean) => (replace ? items.slice(0, -1) : items);
  return {
    ...next,
    history: [...keep(scores, rescore), next.evaluation.score].slice(-ROUND_LIMIT),
    missed_rounds: [...keep(rounds, samePicture), categoriesOf(next)].slice(-ROUND_LIMIT),
  };
}

/** Kinds of detail missed in two or more rounds, most often first. */
export function blindSpots(rounds: readonly string[][], limit = 3): { category: string; rounds: number }[] {
  const counts = new Map<string, number>();
  for (const round of rounds) for (const category of new Set(round)) counts.set(category, (counts.get(category) ?? 0) + 1);
  return [...counts]
    .filter(([, count]) => count > 1)
    .map(([category, count]) => ({ category, rounds: count }))
    .sort((a, b) => b.rounds - a.rounds)
    .slice(0, limit);
}

export function tallySecondLook(marks: Record<string, SecondLookMark> | undefined, total: number) {
  const values = Object.entries(marks ?? {}).filter(([index]) => Number(index) < total).map(([, mark]) => mark);
  return { checked: values.length, seen: values.filter((mark) => mark === "seen").length };
}

export const QUICK_ASKS = [
  { label: "Give me a hint", text: "Give me a hint about where to look next, without telling me the answer." },
  { label: "Show what I missed", text: "Show me what I missed." },
] as const;

/** The learner's own observations from a coach chat, without the quick asks. */
export function observationsFrom(messages: readonly CoachMessage[]): string[] {
  const asks = new Set<string>(QUICK_ASKS.map((ask) => ask.text));
  return messages.filter((message) => message.role === "user" && !asks.has(message.text)).map((message) => message.text);
}

/** The recent turns, trimmed to what the reply request accepts (40 messages of up to 5000 characters). */
export function recentHistory(messages: readonly CoachMessage[]): CoachMessage[] {
  return messages.slice(-40).map((message) => ({ ...message, text: message.text.slice(0, 5000) }));
}
