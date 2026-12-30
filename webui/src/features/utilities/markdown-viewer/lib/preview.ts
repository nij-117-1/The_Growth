// src/features/utilities/markdown-viewer/lib/preview.ts
/** Preview-only helpers. The source text, copy and download are never changed. */

/** A leading YAML front matter block would render as a rule and a heading, so show it as code. */
export function frontMatterAsCode(markdown: string): string {
  return markdown.replace(
    /^---[ \t]*\r?\n((?:[\w-]+[ \t]*:.*\r?\n|[ \t]+.*\r?\n|-[ \t].*\r?\n|#.*\r?\n|[ \t]*\r?\n)+)---[ \t]*(?=\r?\n|$)/,
    (_, body: string) => `\`\`\`yaml\n${body}\`\`\``,
  );
}

export type OutlineItem = {
  /** Position among the document's headings, in order. The preview uses it to find the same heading. */
  index: number;
  /** 1 for "#" up to 6 for "######". */
  level: number;
  /** Plain text of the heading: emphasis marks, code ticks and link targets removed. */
  text: string;
};

const HEADING = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?(?:[ \t]+#+)?[ \t]*$/;
const FENCE = /^ {0,3}(`{3,}|~{3,})/;

/**
 * Headings for the "Sections" list. Fenced code is skipped, so a "# comment"
 * inside a code block is not a section. Empty headings are skipped too.
 * Pass the text through `frontMatterAsCode` first, so front matter is a code block.
 */
export function outlineFromMarkdown(markdown: string): OutlineItem[] {
  const items: OutlineItem[] = [];
  let fence: string | null = null;
  for (const line of markdown.split(/\r?\n/)) {
    const fenceMatch = FENCE.exec(line);
    if (fence !== null) {
      // A closing fence uses the same character and is at least as long as the opening one.
      if (fenceMatch && fenceMatch[1][0] === fence[0] && fenceMatch[1].length >= fence.length && line.trim() === fenceMatch[1]) {
        fence = null;
      }
      continue;
    }
    if (fenceMatch) {
      fence = fenceMatch[1];
      continue;
    }
    const heading = HEADING.exec(line);
    if (!heading) continue;
    const text = (heading[2] ?? "")
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/[*_`~]/g, "")
      .trim();
    if (!text) continue;
    items.push({ index: items.length, level: heading[1].length, text });
  }
  return items;
}

/** GitHub-style heading slug: "Set up & run" becomes "set-up--run". */
export function slugify(heading: string): string {
  return heading.trim().toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s_-]/gu, "").replace(/\s/g, "-");
}

/** The element a "#anchor" link points to: an id (footnotes) or a heading with that slug. */
export function findAnchorTarget(root: HTMLElement, anchor: string): Element | null {
  let name = anchor;
  try {
    name = decodeURIComponent(anchor);
  } catch {
    // A stray "%" in the link: use it as written.
  }
  const byId = root.querySelector(`[id="${CSS.escape(name)}"]`);
  if (byId) return byId;
  const headings = Array.from(root.querySelectorAll("h1, h2, h3, h4, h5, h6"));
  return headings.find((heading) => slugify(heading.textContent ?? "") === name.toLowerCase()) ?? null;
}
