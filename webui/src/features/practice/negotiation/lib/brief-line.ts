// src/features/practice/negotiation/lib/brief-line.ts
/**
 * Pure: turns the model's markdown brief text into one plain line for the collapsed brief summary.
 * The full brief keeps its markdown; this only trims the preview.
 */

const MAX_LENGTH = 160;

export function briefLine(markdown: string): string {
  const plain = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[*_`#>]+/g, "")
    .replace(/^\s*(?:[-+]|\d+\.)\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
  if (plain.length <= MAX_LENGTH) return plain;
  const cut = plain.slice(0, MAX_LENGTH);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 80 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}
