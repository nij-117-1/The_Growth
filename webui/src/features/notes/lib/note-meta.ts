// src/features/notes/lib/note-meta.ts
/**
 * Pure Markdown helpers for the Notes app: title, headings, #tags, [[wikilinks]]
 * and link resolution. No filesystem access, so it runs in the browser and on
 * the server.
 */

import { blankFrontmatter, frontmatterLines, mapOutsideCode } from "./markdown-prep";

export interface NoteHeading {
  level: number;
  text: string;
  /** Anchor id used by the preview and the outline. */
  slug: string;
  /** 0-based source line, used to jump to the heading. */
  line: number;
}

export interface NoteMeta {
  title: string;
  /** Raw wikilink targets, e.g. "Project Plan" from [[Project Plan|plan]]. */
  links: string[];
  tags: string[];
  headings: NoteHeading[];
}

export interface IndexedNote extends NoteMeta {
  path: string;
}

/** Removes fenced and inline code so links and tags inside code are ignored. */
export function stripCode(markdown: string): string {
  const blank = (block: string) => block.replace(/[^\n]/g, "");
  return markdown.replace(/(```|~~~)[\s\S]*?\1/g, blank).replace(/`[^`\n]*`/g, "");
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "-");
}

/** Tags listed in the settings block: "tags: [a, b]", "tags: a, b" or a "- a" list. */
function frontmatterTags(markdown: string): string[] {
  const block = markdown.split("\n").slice(1, Math.max(1, frontmatterLines(markdown) - 1));
  const at = block.findIndex((line) => /^tags:/i.test(line));
  if (at === -1) return [];
  const inline = block[at].slice(5).trim();
  const values: string[] = inline ? inline.replace(/^\[|\]$/g, "").split(",") : [];
  for (let i = at + 1; !inline && i < block.length; i += 1) {
    const item = /^\s*-\s+(.+)$/.exec(block[i]);
    if (!item) break;
    values.push(item[1]);
  }
  return values.map((v) => v.trim().replace(/^["'#]+|["']+$/g, "")).filter(Boolean);
}

export function parseNoteMeta(markdown: string): NoteMeta {
  const body = stripCode(blankFrontmatter(markdown));

  const links = Array.from(body.matchAll(/\[\[([^\]\n]+?)\]\]/g))
    .map((m) => m[1].split("|")[0].split("#")[0].trim())
    .filter(Boolean);

  const tags = Array.from(
    new Set([
      ...frontmatterTags(markdown),
      ...Array.from(body.matchAll(/(?:^|\s)#([A-Za-z][\w/-]{0,60})/g), (m) => m[1]),
    ]),
  );

  const headings: NoteHeading[] = [];
  for (const [index, line] of body.split("\n").entries()) {
    const match = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
    if (match) {
      const text = match[2].trim();
      headings.push({ level: match[1].length, text, slug: slugify(text), line: index });
    }
  }

  const firstH1 = headings.find((h) => h.level === 1);
  return { title: firstH1?.text ?? "", links, tags, headings };
}

/** Finds the note a wikilink points to: match on file name first, then on relative path. */
export function resolveLink(target: string, paths: string[]): string | null {
  const wanted = target.trim().toLowerCase();
  if (!wanted) return null;
  const matches = paths.filter((p) => {
    const noExt = p.replace(/\.md$/i, "");
    const base = noExt.split("/").pop() ?? noExt;
    return base.toLowerCase() === wanted || noExt.toLowerCase() === wanted;
  });
  matches.sort((a, b) => a.length - b.length);
  return matches[0] ?? null;
}

/** Turns [[target]] and [[target|label]] into ordinary links the preview can render. */
export function rewriteWikilinks(markdown: string): string {
  return mapOutsideCode(markdown, (line) =>
    line.replace(/\[\[([^\]\n]+?)\]\]/g, (_, inner: string) => {
      const [target, label] = inner.split("|");
      const cleanTarget = target.split("#")[0].trim();
      const text = (label ?? target).trim();
      return `[${text}](wikilink:${encodeURIComponent(cleanTarget)})`;
    }),
  );
}

/**
 * Joins a note-relative path onto its folder and collapses "." and "..".
 * resolveRelative("Projects", "../assets/a.png") -> "assets/a.png".
 * Returns null if the result would climb above the notes root.
 */
export function resolveRelative(fromDir: string, rel: string): string | null {
  const parts = (fromDir ? fromDir.split("/") : []).concat(rel.split("/"));
  const out: string[] = [];
  for (const part of parts) {
    if (!part || part === ".") continue;
    if (part === "..") {
      if (out.length === 0) return null;
      out.pop();
    } else {
      out.push(part);
    }
  }
  return out.join("/");
}

/** The path of `target` (root-relative) as seen from the folder `fromDir`. */
export function relativeFrom(fromDir: string, target: string): string {
  const from = fromDir ? fromDir.split("/") : [];
  const to = target.split("/");
  let common = 0;
  while (common < from.length && common < to.length - 1 && from[common] === to[common]) common += 1;
  const ups = from.slice(common).map(() => "..");
  return [...ups, ...to.slice(common)].join("/") || to[to.length - 1];
}

/** Folder part of a note path: "Projects/Plan.md" -> "Projects". */
export function dirOf(path: string): string {
  const i = path.lastIndexOf("/");
  return i === -1 ? "" : path.slice(0, i);
}
