// src/features/practice/testing-portal/lib/reasoning.ts
/** Some models return the list as a JSON array inside the string. Shows it as a Markdown list. */
export function reasoningMarkdown(text: string): string {
  if (!text.trim().startsWith("[")) return text;
  try {
    const value: unknown = JSON.parse(text);
    if (Array.isArray(value) && value.every((line) => typeof line === "string")) {
      return value.map((line) => `- ${line}`).join("\n");
    }
  } catch {
    // Not JSON: it is ordinary text that happens to start with a bracket.
  }
  return text;
}
