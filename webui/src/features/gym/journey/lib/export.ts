// src/features/gym/journey/lib/export.ts
/** Saved work as a Markdown file. Pure. */
import { formatDay, type WorkItem } from "./progress";

/** Quoted, so headings or rules typed by the person cannot break the file's layout. */
const quote = (text: string) => text.split(/\r?\n/).map((line) => `> ${line}`).join("\n");

export function toMarkdown(items: readonly WorkItem[], today: string): string {
  const parts = [`# My Mind Gym work`, `Downloaded ${formatDay(today)}. Attempts: ${items.length}.`];
  for (const item of items) {
    parts.push(`## ${item.title}, ${formatDay(item.day)}`);
    if (item.field) parts.push(`Field: ${item.field.replace(/\s+/g, " ")}`);
    if (item.prompt) parts.push(`**Task**\n\n${quote(item.prompt)}`);
    parts.push(`**My attempt**\n\n${quote(item.response)}`);
    const feedback = item.feedback;
    if (!feedback) continue;
    parts.push("**AI feedback**");
    for (const [label, value] of [
      ["What worked", feedback.strength],
      ["Improve", feedback.improve],
      ["Try next", feedback.nextStep],
      ["Example", feedback.example],
    ]) {
      if (value) parts.push(`${label}:\n\n${quote(value)}`);
    }
  }
  return `${parts.join("\n\n")}\n`;
}
