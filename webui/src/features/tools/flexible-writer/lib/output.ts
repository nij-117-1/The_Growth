/** Turns the model's transformed data into what is shown and what is copied. Pure. */

/** Older saved results can hold objects instead of text: show those as a JSON code block. */
export function outputMarkdown(data: unknown): string {
  if (typeof data === "string") return data.trim();
  return `\`\`\`json\n${JSON.stringify(data ?? null, null, 2)}\n\`\`\``;
}

/** Copy and reuse take the content only: one fence around the whole output is removed. */
export function plainOutput(data: unknown): string {
  const text = outputMarkdown(data);
  const fenced = /^```[^\n`]*\n([\s\S]*?)\n```$/.exec(text);
  return fenced && !/^```/m.test(fenced[1]) ? fenced[1] : text;
}
