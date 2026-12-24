// src/lib/markdown-cards.ts
/**
 * Pure splitter that turns a Markdown string into card-ready sections (no React,
 * no I/O, so it can be unit tested).
 *
 *  - A "## Heading" starts a section card.
 *  - A "---" line starts a new section card (and is dropped).
 *  - A "### Heading" inside a section starts an item card within it.
 *  - Text before the first "###" in a section is the section's intro.
 *  - Lines inside fenced code blocks are never treated as headings or rules.
 */

export interface MarkdownCardItem {
  title: string;
  body: string;
}

export interface MarkdownCardSection {
  /** Section heading, or "" when the content has no "##" heading. */
  title: string;
  /** Markdown shown before the first item card. */
  intro: string;
  items: MarkdownCardItem[];
}

const FENCE = /^\s*(`{3,}|~{3,})(.*)$/;
const RULE = /^\s*---\s*$/;
const H2 = /^##\s+(.+?)\s*#*\s*$/;
const H3 = /^###\s+(.+?)\s*#*\s*$/;

/** The open fence after `line`. A block closes only on the same character, at least as long, with no info text. */
function nextFence(line: string, open: string): string {
  const match = FENCE.exec(line);
  if (!match) return open;
  const [, marker, rest] = match;
  if (!open) return marker;
  return marker[0] === open[0] && marker.length >= open.length && !rest.trim() ? "" : open;
}

/** Keeps a leading "1." or "-" in a card title as text, so it is not rendered as a list or quote. */
export function escapeBlockMarkers(title: string): string {
  return title.replace(/^(\d+)([.)])(?=\s|$)/, "$1\\$2").replace(/^([-+*>#])(?=\s)/, "\\$1");
}

/**
 * Makes model output safe for remark-math, outside code spans and fenced blocks:
 *  - "\\[ … \\]" and "\\( … \\)" become "$$ … $$" and "$ … $" when they look like math.
 *  - A "$" that starts an amount ("$5 and $10") is escaped, so prices are not typeset as a formula.
 */
export function normalizeMath(content: string): string {
  if (!content.includes("$") && !content.includes("\\")) return content;
  const out: string[] = [];
  let prose: string[] = [];
  let fence = "";
  const flush = () => {
    if (prose.length) out.push(normalizeProse(prose.join("\n")));
    prose = [];
  };
  for (const line of content.split("\n")) {
    const next = nextFence(line, fence);
    if (fence || next) {
      flush();
      out.push(line);
    } else {
      prose.push(line);
    }
    fence = next;
  }
  flush();
  return out.join("\n");
}

const CODE_SPAN = /(`+)(?:(?!\1)[\s\S])+?\1/g;
const LOOKS_LIKE_MATH = /[\\^_=+<>{}]/;

function normalizeProse(text: string): string {
  const spans: string[] = [];
  const masked = text.replace(CODE_SPAN, (span) => `\u0000${spans.push(span) - 1}\u0000`);
  const result = masked
    .replace(/(?<!\\)\\\[([\s\S]+?)\\\]/g, (all, body: string) =>
      LOOKS_LIKE_MATH.test(body) ? `$$${body}$$` : all
    )
    .replace(/(?<!\\)\\\(([^\n]+?)\\\)/g, (all, body: string) =>
      LOOKS_LIKE_MATH.test(body) ? `$${body.trim()}$` : all
    )
    // Pandoc's rule: a closing "$" cannot follow a space or precede a digit. If the next "$" on the
    // line breaks it, an opening "$" before a digit is a currency sign.
    .replace(/(?<![\\$])\$(?=\d)(?=[^$\n]*(?:$|\s\$|\$\d))/gm, "\\$");
  return result.replace(/\u0000(\d+)\u0000/g, (_, index: string) => spans[Number(index)]);
}

export function splitMarkdownCards(content: string): MarkdownCardSection[] {
  const sections: { title: string; intro: string[]; items: { title: string; body: string[] }[] }[] = [];
  let section: (typeof sections)[number] | null = null;
  let item: { title: string; body: string[] } | null = null;
  let fence = ""; // the marker that opened the current code block, "" outside one

  const openSection = (title: string) => {
    section = { title, intro: [], items: [] };
    sections.push(section);
    item = null;
  };

  for (const line of content.split("\n")) {
    const wasInFence = fence !== "";
    fence = nextFence(line, fence);

    if (!wasInFence && !fence) {
      if (RULE.test(line)) {
        section = null;
        item = null;
        continue;
      }
      const h2 = H2.exec(line);
      if (h2) {
        openSection(h2[1]);
        continue;
      }
      const h3 = H3.exec(line);
      if (h3) {
        if (!section) openSection("");
        item = { title: h3[1], body: [] };
        section!.items.push(item);
        continue;
      }
    }

    if (!section) openSection("");
    if (item) item.body.push(line);
    else section!.intro.push(line);
  }

  return sections
    .map((s) => ({
      title: s.title,
      intro: s.intro.join("\n").trim(),
      items: s.items.map((i) => ({ title: i.title, body: i.body.join("\n").trim() })),
    }))
    .filter((s) => s.title || s.intro || s.items.length > 0);
}
