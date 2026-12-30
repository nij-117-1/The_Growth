// src/features/gym/stego/lib/drill.ts
/**
 * Builds a Find drill: ordinary messages, some with a hidden secret and some clean, including
 * clean messages with real invisible characters that are not secrets. Runs in the browser.
 */
import { hideWhitespace, hideZeroWidth, type TextMethod } from "./stego";

export interface DrillItem {
  id: number;
  text: string;
  hidden: boolean;
}

export interface DrillAnswer {
  item: DrillItem;
  /** Set only for hidden items, so the learner can check the secret after marking. */
  method?: TextMethod;
  secret?: string;
}

const LINES = [
  "Delivery van is at bay 4 until noon.",
  "Ravi has the spare keys this week.",
  "Stock count moved to Friday afternoon.",
  "Printer on floor two needs new toner.",
  "Lunch order closes at eleven.",
  "The lift on the east side is out of use.",
  "Visitor badges are in the top drawer.",
  "Rota for the weekend is on the wall.",
  "Parcel for Mrs Dean was left at reception.",
  "Fire drill is booked for the third of the month.",
  "Please log every return in the book.",
  "The meeting room is free after three.",
  "Coffee machine is being serviced on Monday.",
  "Shift swap request is pending approval.",
  "Heating in the back office is set to 20 degrees.",
  "New starters meet HR at nine.",
  "The car park gate code has not changed.",
  "Cleaning crew comes in after six.",
];

/** Clean text that looks odd on purpose: real invisible characters with an ordinary job. */
const DECOYS = [
  "Team photo at the five o'clock drinks: 👨‍👩‍👧 Everyone is welcome.",
  "Share the skin-tone emoji 👍🏽 on the thread if you agree.",
  "The door code stays the same; ask the office manager if it changes.",
];

const ZERO_SECRETS = ["MEET AT NOON", "BLUE DOOR", "SAFE HOUSE", "NEW KEY", "HOLD POSITION"];
const SPACE_SECRETS = ["GO", "NO", "OK", "AT", "ON"];

const pick = <T,>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)];

function shuffled<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** A clean message with a plausible odd touch: a stray trailing space on a single line. */
const sloppyCopy = (lines: string[]) => lines.map((line, i) => (i === 0 ? `${line} ` : line)).join("\n");

export function buildFindDrill(count = 8): DrillAnswer[] {
  const answers: DrillAnswer[] = [];
  const hiddenCount = Math.ceil(count / 2);
  const decoyCount = Math.max(0, count - hiddenCount - 1);

  for (let i = 0; i < hiddenCount; i++) {
    const method: TextMethod = i % 2 === 0 ? "zero-width" : "whitespace";
    if (method === "zero-width") {
      const cover = shuffled(LINES).slice(0, 3).join(" ");
      const secret = pick(ZERO_SECRETS);
      answers.push({ item: { id: 0, text: hideZeroWidth(cover, secret), hidden: true }, method, secret });
    } else {
      // Two-letter secrets fit in 12 lines.
      const cover = shuffled(LINES).slice(0, 12).join("\n");
      const secret = pick(SPACE_SECRETS);
      answers.push({ item: { id: 0, text: hideWhitespace(cover, secret), hidden: true }, method, secret });
    }
  }

  for (let i = 0; i < decoyCount; i++) {
    answers.push({ item: { id: 0, text: pick(DECOYS), hidden: false } });
  }
  answers.push({ item: { id: 0, text: sloppyCopy(shuffled(LINES).slice(0, 4)), hidden: false } });

  const order = shuffled(answers);
  return order.slice(0, count).map((answer, index) => ({ ...answer, item: { ...answer.item, id: index } }));
}

export type DrillKind = TextMethod | "clean";

export const DRILL_KINDS: readonly DrillKind[] = ["zero-width", "whitespace", "clean"];

export const kindOf = (answer: DrillAnswer): DrillKind => (answer.item.hidden && answer.method ? answer.method : "clean");

/** Why a clean message looked odd, so a false alarm teaches something. */
export function explainClean(text: string): string {
  if (text.includes("\u200D")) return "The only invisible characters are joiners that glue emoji together. That is their ordinary job.";
  if (/[ \t]$/m.test(text)) return "One stray space at a line end is a sloppy copy. A hidden message needs a long run of lines.";
  return "Nothing invisible carries data here. The characters are all ordinary.";
}
