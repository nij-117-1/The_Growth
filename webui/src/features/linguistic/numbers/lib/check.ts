/** Checks what the learner typed against the generated value. Pure. */
import { DECIMAL_CURRENCIES, type Value } from "./values";

export interface Answer {
  text: string;
  /** Dates only. */
  month: string;
  day: string;
  year: string;
}

export const EMPTY_ANSWER: Answer = { text: "", month: "", day: "", year: "" };

/** Full-width, Arabic, Persian, Devanagari, Bengali and Thai digits become 0-9. */
export function asciiDigits(text: string): string {
  const zeros = [0x660, 0x6f0, 0x966, 0x9e6, 0xe50];
  return text.normalize("NFKC").replace(/\p{Nd}/gu, (digit) => {
    const code = digit.codePointAt(0)!;
    const zero = zeros.find((start) => code >= start && code <= start + 9);
    return zero === undefined ? digit : String(code - zero);
  });
}

function parseAmount(text: string, decimals: boolean): number | null {
  let cleaned = asciiDigits(text).replace(/[^\d.,٫]/g, "").replace(/^[.,]+|[.,]+$/g, "").replace("٫", ".");
  const fraction = decimals ? /[.,](\d{1,2})$/.exec(cleaned) : null;
  if (fraction) cleaned = cleaned.slice(0, fraction.index);
  const whole = cleaned.replace(/[.,]/g, "");
  return whole === "" ? null : Number(fraction ? `${whole}.${fraction[1]}` : whole);
}

function timeMatches(text: string, hour: number, minute: number): boolean {
  const cleaned = asciiDigits(text).toLowerCase().replace(/[\s.]/g, "");
  const match = /^(\d{1,2})(?:[:h]?(\d{2}))?(am|pm)?$/.exec(cleaned);
  if (!match) return false;
  const [, h, m = "0", half] = match;
  const typed = Number(h);
  if (Number(m) !== minute) return false;
  if (half) return typed >= 1 && typed <= 12 && (typed % 12) + (half === "pm" ? 12 : 0) === hour;
  // Without am or pm, a 12-hour answer counts.
  return typed === hour || (typed >= 1 && typed <= 12 && typed % 12 === hour % 12);
}

export function isComplete(value: Value, answer: Answer): boolean {
  if (value.kind === "date") return Boolean(answer.month && answer.day.trim() && (value.year === null || answer.year.trim()));
  return /\p{Nd}/u.test(answer.text);
}

export function isRight(value: Value, answer: Answer): boolean {
  switch (value.kind) {
    case "number":
      return parseAmount(answer.text, false) === value.n;
    case "price":
      return parseAmount(answer.text, DECIMAL_CURRENCIES.has(value.currency) || !Number.isInteger(value.amount)) === value.amount;
    case "time":
      return timeMatches(answer.text, value.hour, value.minute);
    case "date":
      return (
        Number(answer.month) === value.month &&
        Number(asciiDigits(answer.day)) === value.day &&
        (value.year === null || Number(asciiDigits(answer.year)) === value.year)
      );
    case "phone":
      return asciiDigits(answer.text).replace(/\D/g, "") === value.groups.join("");
  }
}
