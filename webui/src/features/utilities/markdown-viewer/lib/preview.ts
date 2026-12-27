// src/features/utilities/markdown-viewer/lib/preview.ts
/** Preview-only helpers. The source text, copy and download are never changed. */

/** A leading YAML front matter block would render as a rule and a heading, so show it as code. */
export function frontMatterAsCode(markdown: string): string {
  return markdown.replace(
    /^---[ \t]*\r?\n((?:[\w-]+[ \t]*:.*\r?\n|[ \t]+.*\r?\n|-[ \t].*\r?\n|#.*\r?\n|[ \t]*\r?\n)+)---[ \t]*(?=\r?\n|$)/,
    (_, body: string) => `\`\`\`yaml\n${body}\`\`\``,
  );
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
