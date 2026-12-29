/** Pure rules for "Be the liar": a clash only counts if both quotes are really there. No I/O. */
import type { Judgement } from "../types";

const MIN_QUOTE_CHARS = 4;

/** This many dodged answers, half of the questions, and nobody believes you. */
export const STONEWALL_LIMIT = 3;
/** A short line that only says you cannot say. It asserts nothing, so it cannot clash with anything. */
const DODGE = /\b(do ?n[o']t (really )?(remember|recall|know)|can ?(not|'t) (remember|recall|say)|not sure|no idea|no comment)\b/i;
const MAX_DODGE_CHARS = 60;
export const isDodge = (answer: string) => !answer.trim() || (answer.length <= MAX_DODGE_CHARS && DODGE.test(answer.replace(/\u2019/g, "'")));

const flat = (text: string) =>
  text.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d"]/g, "").replace(/\s+/g, " ").trim().replace(/^'+|['.,;:!?]+$/g, "");

/** Drops invented quotes and dodges. `said` is the story then each answer; `evidence` is every exhibit. */
export function judge(result: Judgement, said: readonly string[], evidence: readonly string[]) {
  const found = (quote: string, texts: readonly string[]) => {
    const wanted = flat(quote);
    return wanted.length >= MIN_QUOTE_CHARS && texts.some((text) => flat(text).includes(wanted));
  };
  const clashes = result.clashes.filter(
    (c) => !isDodge(c.your_quote) && found(c.your_quote, said) && found(c.other_quote, [...evidence, ...said]) && flat(c.your_quote) !== flat(c.other_quote),
  );
  const admission = found(result.admission, said) ? result.admission : "";
  const stonewalled = said.slice(1).filter(isDodge).length >= STONEWALL_LIMIT;
  const outcome = admission || clashes.length ? "caught" : stonewalled ? "stonewalled" : "believed";
  return { outcome, admission, clashes, advice: result.advice } as const;
}
