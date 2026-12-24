/**
 * Turns feed HTML into plain text with paragraph breaks. Feed markup is never
 * rendered; the result is only ever shown as React text. Every pattern excludes
 * "<" inside a tag, so hostile input cannot make matching quadratic.
 */

const NAMED: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  hellip: "…",
  copy: "©",
  reg: "®",
  trade: "™",
};

/** Decodes numeric and common named entities, once. */
export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]{2,8});/gi, (match, body: string) => {
    if (body[0] !== "#") return NAMED[body.toLowerCase()] ?? match;
    const code = body[1].toLowerCase() === "x" ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
  });
}

const BLOCK = new Set(["p", "div", "br", "li", "ul", "ol", "h1", "h2", "h3", "h4", "h5", "h6", "blockquote", "pre", "tr", "table", "section", "article", "figure", "hr"]);
const HIDDEN = new Set(["script", "style", "noscript", "template", "svg", "iframe", "nav", "form", "button", "select"]);

/** Removes comments without a backtracking pattern. */
function stripComments(html: string): string {
  const parts = html.split("<!--");
  return parts
    .map((part, index) => {
      if (index === 0) return part;
      const end = part.indexOf("-->");
      return end === -1 ? "" : part.slice(end + 3);
    })
    .join("");
}

/** Plain text of an HTML fragment. Paragraphs are separated by a blank line. */
export function htmlToText(html: string): string {
  const source = stripComments(html).replace(/\s+/g, " ");
  const tag = /<(\/?)([a-z][a-z0-9:-]*)[^<>]*>/gi;
  let out = "";
  let last = 0;
  let hidden = "";
  for (let match = tag.exec(source); match; match = tag.exec(source)) {
    const closing = match[1] === "/";
    const name = match[2].toLowerCase();
    if (!hidden) out += source.slice(last, match.index);
    last = tag.lastIndex;
    if (hidden) {
      if (closing && name === hidden) hidden = "";
      continue;
    }
    if (HIDDEN.has(name) && !closing && !match[0].endsWith("/>")) hidden = name;
    else if (BLOCK.has(name)) out += !closing && name === "li" ? "\n• " : "\n\n";
  }
  if (!hidden) out += source.slice(last);
  return decodeEntities(out)
    .replace(/[^\S\n]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
