/**
 * Markdown joins single newlines into one paragraph. Posts and rewritten text rely on their line
 * breaks, so turn each one into a Markdown hard break. Fenced code blocks are left alone. Pure.
 */
export function keepLineBreaks(text: string): string {
  return text
    .split(/(^[ \t]*(?:```|~~~)[\s\S]*?^[ \t]*(?:```|~~~)[ \t]*$)/m)
    .map((part, index) => (index % 2 ? part : part.replace(/([^\n])\n(?=[^\n])/g, "$1  \n")))
    .join("");
}
