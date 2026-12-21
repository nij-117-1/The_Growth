// src/features/learning/arxiv/lib/html-text.ts
/**
 * Turns an arXiv HTML page (LaTeXML output) into plain text with "## " section headings.
 * Pure string work with no DOM, so it runs in plain Node tests. The output is only ever
 * sent to the model as text, never rendered as HTML.
 */

const NAMED: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
};

function decodeEntities(text: string): string {
  return text
    .replace(/&([a-z]+);/gi, (m, name: string) => NAMED[name.toLowerCase()] ?? m)
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Math.min(Number(n), 0x10ffff)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(Math.min(parseInt(n, 16), 0x10ffff)));
}

export function htmlToPaperText(html: string): string {
  let text = html;
  // Keep only the article body when the page marks it.
  const body = /<article[\s\S]*<\/article>/i.exec(text);
  if (body) text = body[0];

  text = text
    .replace(/<(script|style|nav|header|footer|svg|button|form)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    // Math: keep the TeX source the page stores in alttext.
    .replace(/<math\b[^>]*?alttext="([^"]*)"[^>]*>[\s\S]*?<\/math>/gi, (_, alt: string) => ` ${alt} `)
    .replace(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi, (_, _level: string, inner: string) => `\n\n## ${inner.replace(/<[^>]+>/g, " ")}\n`)
    .replace(/<\/(p|div|li|tr|section|figcaption|caption|blockquote)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ");

  return decodeEntities(text)
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
