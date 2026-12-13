// src/features/linguistic/lib/result-markdown.ts
/**
 * Turns a structured tool result (nested objects/arrays of strings, numbers
 * and booleans) into readable Markdown, so Copy / Download work for every
 * result type without a hand-written serializer per tool.
 */

function titleCase(key: string): string {
  const words = key.replace(/[_-]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function renderValue(value: unknown, depth: number, lines: string[]): void {
  if (value === null || value === undefined || value === "") return;
  if (Array.isArray(value)) {
    for (const item of value) {
      if (item !== null && typeof item === "object") {
        renderValue(item, depth + 1, lines);
        lines.push("");
      } else if (item !== "" && item !== undefined && item !== null) {
        lines.push(`- ${String(item)}`);
      }
    }
    return;
  }
  if (typeof value === "object") {
    for (const [key, inner] of Object.entries(value as Record<string, unknown>)) {
      if (inner === null || inner === undefined || inner === "") continue;
      const heading = "#".repeat(Math.min(depth + 2, 6));
      if (typeof inner === "object") {
        lines.push(`${heading} ${titleCase(key)}`, "");
        renderValue(inner, depth + 1, lines);
        lines.push("");
      } else {
        lines.push(`**${titleCase(key)}:** ${String(inner)}`, "");
      }
    }
    return;
  }
  lines.push(String(value));
}

/** Markdown for any JSON-like result. `title` becomes the top heading. */
export function resultToMarkdown(result: unknown, title?: string): string {
  const lines: string[] = [];
  if (title) lines.push(`# ${title}`, "");
  renderValue(result, 0, lines);
  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
}
