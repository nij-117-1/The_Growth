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

/** What the reading view and print show: no task keys, and "> [!NOTE]" drawn as a label. */
export function prepareForReading(markdown: string): string {
  return mapOutsideCode(markdown, (line) =>
    line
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
 * Rewrites [[links]] that pointed at `from` so they point at `to`. `paths` is the list of
 * note paths before the rename. Labels and "#heading" parts are kept.
 */
export function renameLinks(content: string, paths: string[], from: string, to: string): string {
  const after = paths.map((p) => (p === from ? to : p));
  return mapOutsideCode(content, (line) =>
    line.replace(/\[\[([^\]\n|#]+)((?:[#|][^\]\n]*)?)\]\]/g, (all, target: string, rest: string) => {
      if (resolveLink(target, paths) !== from) return all;
      const short = baseName(to);
      const usePath = target.includes("/") || resolveLink(short, after) !== to;
      return `[[${usePath ? to.replace(/\.md$/i, "") : short}${rest}]]`;
    }),
  );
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
