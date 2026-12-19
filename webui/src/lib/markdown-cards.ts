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

const FENCE = /^\s*(```|~~~)/;
const RULE = /^\s*---\s*$/;
const H2 = /^##\s+(.+?)\s*#*\s*$/;
const H3 = /^###\s+(.+?)\s*#*\s*$/;

export function splitMarkdownCards(content: string): MarkdownCardSection[] {
  const sections: { title: string; intro: string[]; items: { title: string; body: string[] }[] }[] = [];
  let section: (typeof sections)[number] | null = null;
  let item: { title: string; body: string[] } | null = null;
  let inFence = false;

  const openSection = (title: string) => {
    section = { title, intro: [], items: [] };
    sections.push(section);
    item = null;
  };

  for (const line of content.split("\n")) {
    if (FENCE.test(line)) inFence = !inFence;

    if (!inFence) {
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
