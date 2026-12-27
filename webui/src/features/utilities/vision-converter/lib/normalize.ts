// src/features/utilities/vision-converter/lib/normalize.ts
/** Reads the model output defensively, so a missing or wrongly typed field becomes empty Markdown. */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function textOf(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function normalizeMarkdown(value: unknown): string {
  return isRecord(value) ? unwrapFence(textOf(value.markdownOutput)) : "";
}

/** Models often wrap the whole answer in ```markdown, which would show the result as raw code. */
export function unwrapFence(markdown: string): string {
  const match = /^```(?:markdown|md)[ \t]*\r?\n([\s\S]*?)\r?\n```$/i.exec(markdown);
  return match ? match[1].trim() : markdown;
}
