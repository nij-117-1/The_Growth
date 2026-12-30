/**
 * Values for the listening drill: made in code and turned into locale text with Intl, so the
 * browser voice reads them in the target language. Pure.
 */
import type { Level } from "../../language-profiles/types";

export const KINDS = ["number", "price", "time", "date", "phone"] as const;
export type Kind = (typeof KINDS)[number];

export type Value =
  | { kind: "number"; n: number }
  | { kind: "price"; amount: number; currency: string }
  | { kind: "time"; hour: number; minute: number }
  | { kind: "date"; month: number; day: number; year: number | null }
  | { kind: "phone"; groups: string[] };

export type Random = () => number;

const NUMBER_MAX: Record<Level, number> = { A1: 100, A2: 1000, B1: 10_000, B2: 100_000, C1: 10_000_000, C2: 100_000_000 };
const MINUTE_STEP: Record<Level, number> = { A1: 30, A2: 15, B1: 5, B2: 1, C1: 1, C2: 1 };

const CURRENCIES: Record<string, string> = {
  ar: "SAR", bn: "BDT", cs: "CZK", da: "DKK", de: "EUR", el: "EUR", en: "USD", es: "EUR", fa: "IRR", fi: "EUR",
  fr: "EUR", he: "ILS", hi: "INR", hu: "HUF", id: "IDR", it: "EUR", ja: "JPY", ko: "KRW", nl: "EUR", nb: "NOK",
  pl: "PLN", pt: "EUR", ro: "RON", ru: "RUB", sv: "SEK", ta: "INR", te: "INR", th: "THB", tr: "TRY",
  uk: "UAH", ur: "PKR", vi: "VND", "zh-CN": "CNY", "zh-HK": "HKD", mr: "INR", gu: "INR", pa: "INR",
  kn: "INR", ml: "INR",
};

export const currencyFor = (tag: string) => CURRENCIES[tag] ?? CURRENCIES[tag.split("-")[0]] ?? "USD";

/** Currencies counted in large units, so prices start higher and have no decimals. */
const PRICE_SCALE: Record<string, number> = { JPY: 100, KRW: 1000, VND: 1000, IDR: 1000, IRR: 1000, HUF: 100 };
/** Currencies that show cents, so a whole amount can still be typed as .00 or ,00. */
export const DECIMAL_CURRENCIES = new Set(["USD", "EUR"]);

const between = (random: Random, min: number, max: number) => min + Math.floor(random() * (max - min + 1));

/** Spreads answers across sizes, so a large range does not mean only large numbers. */
function sized(random: Random, max: number): number {
  const digits = between(random, 1, String(max - 1).length);
  return between(random, digits === 1 ? 0 : 10 ** (digits - 1), Math.min(max, 10 ** digits - 1));
}

export function makeValue(kind: Kind, level: Level, tag: string, year: number, random: Random): Value {
  const advanced = level !== "A1" && level !== "A2";
  switch (kind) {
    case "number":
      return { kind, n: sized(random, NUMBER_MAX[level]) };
    case "price": {
      const currency = currencyFor(tag);
      const whole = Math.max(1, sized(random, Math.min(NUMBER_MAX[level], 10_000))) * (PRICE_SCALE[currency] ?? 1);
      const cents = advanced && DECIMAL_CURRENCIES.has(currency) ? between(random, 1, 99) / 100 : 0;
      return { kind, amount: whole + cents, currency };
    }
    case "time": {
      const step = MINUTE_STEP[level];
      return { kind, hour: between(random, level === "A1" ? 1 : 0, level === "A1" ? 12 : 23), minute: between(random, 0, 60 / step - 1) * step };
    }
    case "date": {
      const month = between(random, 1, 12);
      const days = new Date(Date.UTC(2001, month, 0)).getUTCDate();
      return { kind, month, day: between(random, 1, days), year: advanced ? between(random, year - 30, year + 5) : null };
    }
    case "phone": {
      const lengths = level === "A1" ? [3, 4] : level === "A2" ? [3, 3, 4] : [3, 4, 4];
      return { kind, groups: lengths.map((length) => Array.from({ length }, () => between(random, 0, 9)).join("")) };
    }
  }
}

/** A fixed sample for the start card. It is never asked in a round. */
export function exampleValue(kind: Kind, tag: string): Value {
  switch (kind) {
    case "number":
      return { kind, n: 42 };
    case "price":
      return { kind, amount: 350, currency: currencyFor(tag) };
    case "time":
      return { kind, hour: 15, minute: 30 };
    case "date":
      return { kind, month: 5, day: 3, year: null };
    case "phone":
      return { kind, groups: ["555", "0134"] };
  }
}

/** What the learner types for the sample above, in words, for the start card. */
export const EXAMPLE_ANSWER: Record<Kind, string> = {
  number: "42",
  price: "350",
  time: "15:30",
  date: "the month and the day",
  phone: "5550134",
};

/** The text given to the voice, also shown as the written form after answering. */
export function spokenText(value: Value, tag: string): string {
  switch (value.kind) {
    case "number":
      return new Intl.NumberFormat(tag).format(value.n);
    case "price": {
      const digits = Number.isInteger(value.amount) ? 0 : 2;
      return new Intl.NumberFormat(tag, { style: "currency", currency: value.currency, minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value.amount);
    }
    case "time":
      return new Intl.DateTimeFormat(tag, { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(Date.UTC(2001, 0, 1, value.hour, value.minute));
    case "date":
      return new Intl.DateTimeFormat(tag, { calendar: "gregory", month: "long", day: "numeric", ...(value.year ? { year: "numeric" } : {}), timeZone: "UTC" })
        .format(Date.UTC(value.year ?? 2001, value.month - 1, value.day));
    case "phone":
      // Spaced digits are read one by one, and commas give a pause between groups.
      return value.groups.map((group) => [...group].join(" ")).join(", ");
  }
}
