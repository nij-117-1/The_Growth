// src/features/linguistic/sentence-of-the-day/lib/format.ts
/**
 * Pure helpers: the learner's calendar date and the Copy/Download document.
 */
import type { SentenceResponse } from "../types";

const DAY_MS = 86_400_000;

/** Local calendar date as YYYY-MM-DD. */
export function localDateString(now: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** The browser's date when it is a plausible "today" (any time zone), else the server's. */
export function resolveToday(clientDate: string | undefined, now: Date): string {
  if (clientDate) {
    const offset = Date.parse(clientDate) - Date.parse(localDateString(now));
    if (Math.abs(offset) <= 2 * DAY_MS) return clientDate;
  }
  return localDateString(now);
}

export function sentenceToMarkdown(result: SentenceResponse): string {
  const lines = [`# ${result.target_sentence.trim()}`];
  const add = (label: string, value: string) => {
    if (value.trim()) lines.push(`${label}${value.trim()}`);
  };
  add("Pronunciation: ", result.pronunciation);
  add("Meaning: ", result.natural_translation);
  add("Word for word: ", result.literal_translation);
  add("## Grammar\n\n", result.grammatical_highlight);
  add("## Culture and use\n\n", result.cultural_context);
  if (result.substitution_options.length) {
    const items = result.substitution_options.map(({ sentence, meaning }) =>
      meaning.trim() ? `- ${sentence} (${meaning.trim()})` : `- ${sentence}`
    );
    lines.push(`## Variations\n\n${items.join("\n")}`);
  }
  const footer = [result.target_language, result.date, "AI-generated"].filter(Boolean).join(" · ");
  return `${lines.join("\n\n")}\n\n_${footer}_\n`;
}
