// src/features/notes/lib/markdown-prep.ts
/**
 * Pure Markdown transforms for notes: text outside code, what the reading view shows,
 * ticking a to-do, keeping [[links]] alive through a rename, and name checks.
 * Every transform keeps the line count, so line numbers still match the source.
 * No filesystem access: runs in the browser and on the server.
 */
import { resolveLink } from "./note-meta";
import { matchTaskLine } from "./note-tasks";

const FENCE = /^\s*(`{3,}|~{3,})/;
const INLINE_CODE = /(`+)(?:(?!\1)[^\n])+?\1/g;

/** Applies `transform` to each line that is not code. Inline code spans are left as they are. */
export function mapOutsideCode(markdown: string, transform: (text: string) => string): string {
  let fence = "";
  return markdown
    .split("\n")
    .map((line) => {
      const marker = FENCE.exec(line)?.[1];
      if (fence) {
        if (marker && marker[0] === fence[0] && marker.length >= fence.length) fence = "";
        return line;
      }
      if (marker) {
        fence = marker;
        return line;
      }
      const spans: string[] = [];
      const masked = line.replace(INLINE_CODE, (span) => `\u0000${spans.push(span) - 1}\u0000`);
      return transform(masked).replace(/\u0000(\d+)\u0000/g, (_, i: string) => spans[Number(i)]);
    })
    .join("\n");
}

/** How many lines the settings block ("---" … "---") at the top of a note takes; 0 if none. */
export function frontmatterLines(markdown: string): number {
  const lines = markdown.split("\n");
  if (lines[0]?.trimEnd() !== "---") return 0;
  // It must start with a "key:" line, so a note that opens with a divider is left alone.
  if (!/^[A-Za-z0-9_-]+:/.test(lines[1] ?? "")) return 0;
  const end = lines.findIndex((line, i) => i > 0 && /^(---|\.\.\.)\s*$/.test(line));
  return end === -1 ? 0 : end + 1;
}

/** Empties the settings block but keeps its lines, so line numbers still match. */
export function blankFrontmatter(markdown: string): string {
  const count = frontmatterLines(markdown);
  return count === 0 ? markdown : markdown.split("\n").map((line, i) => (i < count ? "" : line)).join("\n");
}

const IMAGE_FILE = /\.(png|jpe?g|gif|webp)$/i;

/**
 * Obsidian-style embeds. "![[photo.png]]" becomes an ordinary image; any other
 * "![[Note]]" becomes a plain [[link]].
 */
function rewriteEmbeds(text: string): string {
  return text.replace(/!\[\[([^\]\n]+?)\]\]/g, (_, inner: string) => {
    const target = inner.split("|")[0].trim();
    if (!IMAGE_FILE.test(target)) return `[[${inner}]]`;
    const url = encodeURIComponent(target).replace(/\(/g, "%28").replace(/\)/g, "%29");
    return `![${target.split("/").pop()}](${url})`;
  });
}

/** What the reading view and print show: no task keys, and "> [!NOTE]" drawn as a label. */
export function prepareForReading(markdown: string): string {
  return mapOutsideCode(blankFrontmatter(markdown), (line) =>
    rewriteEmbeds(line)
      .replace(/\s+\^t-[a-z0-9]{4,12}\s*$/, "")
      .replace(/^(\s*>\s*)\[!(\w+)\][+-]?[ \t]*(.*)$/, (_, quote: string, kind: string, title: string) => {
        const label = kind.charAt(0).toUpperCase() + kind.slice(1).toLowerCase();
        // The trailing backslash is a hard line break, so the text starts under the label.
        return `${quote}**${title.trim() || label}**\\`;
      }),
  );
}

/** Ticks or unticks the to-do on this 0-based line. Returns null if the line is not a to-do. */
export function toggleTaskAtLine(content: string, index: number): string | null {
  const lines = content.split("\n");
  const line = lines[index];
  // A quoted to-do ("> - [ ] x") keeps its quote marks.
  const quote = /^(\s*>\s*)*/.exec(line ?? "")?.[0] ?? "";
  const match = line === undefined ? null : matchTaskLine(line.slice(quote.length));
  if (!match) return null;
  const at = quote.length + match.markerIndex;
  lines[index] = `${line.slice(0, at)}[${match.checked ? " " : "x"}]${line.slice(at + 3)}`;
  return lines.join("\n");
}

const baseName = (path: string) => path.replace(/\.md$/i, "").split("/").pop() ?? path;

/**
 * Rewrites [[links]] after notes were renamed or moved, so each still opens the same note.
 * `paths` is the list of note paths before the change and `moves` maps old path to new.
 * Links that still work are left alone. Labels and "#heading" parts are kept.
 */
export function relinkMoved(content: string, paths: string[], moves: Map<string, string>): string {
  const after = paths.map((p) => moves.get(p) ?? p);
  return mapOutsideCode(content, (line) =>
    line.replace(/\[\[([^\]\n|#]+)((?:[#|][^\]\n]*)?)\]\]/g, (all, target: string, rest: string) => {
      const old = resolveLink(target, paths);
      if (!old) return all;
      const next = moves.get(old) ?? old;
      if (resolveLink(target, after) === next) return all;
      const short = baseName(next);
      const usePath = target.includes("/") || resolveLink(short, after) !== next;
      return `[[${usePath ? next.replace(/\.md$/i, "") : short}${rest}]]`;
    }),
  );
}

/** relinkMoved for a single renamed note. */
export function renameLinks(content: string, paths: string[], from: string, to: string): string {
  return relinkMoved(content, paths, new Map([[from, to]]));
}

/** Why a note or folder name cannot be used, or null when it is fine. Mirrors lib/paths.ts. */
export function nameError(raw: string): string | null {
  const name = raw.trim();
  if (!name) return "Enter a name.";
  if (name.length > 120) return "Use 120 characters or fewer.";
  if (name.startsWith(".")) return "A name cannot start with a dot.";
  if (/[\\/\x00-\x1f<>:"|?*]/.test(name)) return 'Remove these characters: / \\ : * ? " < > |';
  return null;
}
