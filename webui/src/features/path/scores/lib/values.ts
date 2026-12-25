/** Pure helpers for Scoreboard values: reading what a person types, and writing it back. */
import { isDateKey, dateKey, parseDateKey } from "../../../tools/tasks/lib/dates";
import type { PackId } from "../../types";

export const SCORE_LIMITS = { name: 60, unit: 20, note: 200, value: 20, metrics: 20, perMetric: 1000, total: 5000 } as const;

/** A time is stored as seconds with this unit, so other apps can read it as a plain number. */
export const TIME_UNIT = "s";
export const PERCENT_UNIT = "%";
const MAX_NUMBER = 1_000_000_000;

export type ValueKind = "number" | "time" | "percent";

export function kindOf(unit: string): ValueKind {
  if (unit === TIME_UNIT) return "time";
  return unit === PERCENT_UNIT ? "percent" : "number";
}

export type Parsed = { ok: true; value: number } | { ok: false; error: string };

const bad = (error: string): Parsed => ({ ok: false, error });

/** Accepts 2:05.4, 1:02:05, 58.4 or 2:05,4. Returns seconds. */
function parseTime(text: string): Parsed {
  const help = "Write the time like 2:05.4 (minutes:seconds) or 58.4 (seconds).";
  const parts = text.replace(",", ".").split(":");
  if (parts.length > 3) return bad(help);
  let seconds = 0;
  for (let i = 0; i < parts.length; i++) {
    const last = i === parts.length - 1;
    if (!(last ? /^\d+(\.\d+)?$/ : /^\d+$/).test(parts[i])) return bad(help);
    const part = Number(parts[i]);
    if (i > 0 && part >= 60) return bad("Minutes and seconds after a colon must be under 60.");
    seconds = seconds * 60 + part;
  }
  if (seconds <= 0 || seconds > MAX_NUMBER) return bad(help);
  return { ok: true, value: Math.round(seconds * 1000) / 1000 };
}

export function parseValue(raw: string, unit: string): Parsed {
  let text = raw.trim();
  if (!text) return bad("Type a result first.");
  if (text.length > SCORE_LIMITS.value) return bad("That number is too long.");
  const kind = kindOf(unit);
  if (kind === "time") return parseTime(text);
  if (kind === "percent") text = text.replace(/\s*%$/, "");
  if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(text)) return bad("Write the number without thousands commas, like 1500.");
  text = text.replace(",", ".");
  if (!/^-?(\d+(\.\d*)?|\.\d+)$/.test(text)) return bad("Use digits only, like 12 or 12.5.");
  const value = Number(text);
  if (Math.abs(value) > MAX_NUMBER) return bad("That number is too big.");
  if (kind === "percent" && (value < 0 || value > 100)) return bad("A percent is from 0 to 100.");
  return { ok: true, value };
}

function formatTime(seconds: number): string {
  const hundredths = Math.round(Math.abs(seconds) * 100);
  const whole = Math.floor(hundredths / 100);
  const fraction = hundredths % 100 ? `.${String(hundredths % 100).padStart(2, "0").replace(/0$/, "")}` : "";
  const h = Math.floor(whole / 3600);
  const m = Math.floor((whole % 3600) / 60);
  const s = whole % 60;
  const two = (n: number) => String(n).padStart(2, "0");
  if (h) return `${h}:${two(m)}:${two(s)}${fraction}`;
  if (m) return `${m}:${two(s)}${fraction}`;
  return `${s}${fraction}`;
}

/** The number as it would be typed into the field, without its unit. */
export function editText(value: number, unit: string): string {
  return kindOf(unit) === "time" ? formatTime(value) : String(Number(value.toFixed(3)));
}

export function formatValue(value: number, unit: string): string {
  const text = editText(value, unit);
  const kind = kindOf(unit);
  if (kind === "time") return text.includes(":") ? text : `${text} s`;
  if (kind === "percent") return `${text}%`;
  return unit ? `${text} ${unit}` : text;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "3 Dec 2026". Fixed format, so the server and the browser always write the same text. */
export function formatDate(key: string): string {
  const [year, month, day] = key.split("-").map(Number);
  return `${day} ${MONTHS[month - 1] ?? ""} ${year}`;
}

/** A real calendar day, not before 1950 and not after `latest`. */
export function isValidDay(key: string, latest: string): boolean {
  return isDateKey(key) && dateKey(parseDateKey(key)) === key && key >= "1950-01-01" && key <= latest;
}

export interface Starter {
  name: string;
  unit: string;
  better: "higher" | "lower";
  hint: string;
}

export const STARTERS: Record<PackId, Starter[]> = {
  medicine: [
    { name: "Mock exam score", unit: PERCENT_UNIT, better: "higher", hint: "Percent from a practice exam" },
    { name: "Cases reviewed in a day", unit: "cases", better: "higher", hint: "Study cases you worked through" },
  ],
  sport: [
    { name: "Race time", unit: TIME_UNIT, better: "lower", hint: "For one distance, like 800 m" },
    { name: "Lift weight", unit: "kg", better: "higher", hint: "The weight on the bar for one lift" },
    { name: "Jump distance", unit: "m", better: "higher", hint: "Long or high jump" },
  ],
  general: [
    { name: "Focused practice", unit: "hours", better: "higher", hint: "Hours in one day without distractions" },
    { name: "Pieces finished", unit: "pieces", better: "higher", hint: "Work you completed, per week or per day" },
  ],
};
