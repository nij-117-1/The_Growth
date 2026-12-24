// src/features/notes/components/editor-extensions.ts
/**
 * CodeMirror extensions for the notes editor:
 *  - slash menu: type "/" at the start of a word to insert Markdown blocks
 *  - "[[" opens a list of notes to link to; Ctrl/⌘+click on a wikilink opens it
 *  - Live Preview (see live-preview.ts) when `live` is on
 *  - to-do lines get a stable key for the Tasks app (see task-keys.ts)
 *  - paste or drop an image to attach it to the note
 */
import { autocompletion, type Completion, type CompletionContext } from "@codemirror/autocomplete";
import { EditorView } from "@codemirror/view";
import { livePreviewPlugin, livePreviewTheme, liveTables, wikilinkTarget } from "./live-preview";
import { taskKeyAssigner } from "./task-keys";

export type ImageHandler = (file: File) => Promise<string | null>;

/* ---------- Slash menu ---------- */

type Insert = (view: EditorView, from: number, to: number) => void;

function insertText(text: string, cursorOffset?: number): Insert {
  return (view, from, to) => {
    view.dispatch({
      changes: { from, to, insert: text },
      selection: { anchor: from + (cursorOffset ?? text.length) },
    });
  };
}

const SLASH_ITEMS: { label: string; detail: string; insert: Insert }[] = [
  { label: "Heading 1", detail: "Large section title", insert: insertText("# ") },
  { label: "Heading 2", detail: "Section title", insert: insertText("## ") },
  { label: "Heading 3", detail: "Sub-section title", insert: insertText("### ") },
  { label: "Bulleted list", detail: "Simple list", insert: insertText("- ") },
  { label: "Numbered list", detail: "Ordered steps", insert: insertText("1. ") },
  { label: "To-do", detail: "Checkbox task", insert: insertText("- [ ] ") },
  { label: "Quote", detail: "Block quote", insert: insertText("> ") },
  { label: "Callout", detail: "Highlighted note", insert: insertText("> [!NOTE]\n> ") },
  { label: "Code block", detail: "Fenced code", insert: insertText("```\n\n```", 4) },
  { label: "Table", detail: "3 column table", insert: insertText("| Column | Column | Column |\n| --- | --- | --- |\n|  |  |  |\n", 2) },
  { label: "Divider", detail: "Horizontal rule", insert: insertText("\n---\n") },
  { label: "Link", detail: "Link to a URL", insert: insertText("[text](https://)", 1) },
  { label: "Wikilink", detail: "Link to another note", insert: insertText("[[Note name]]", 2) },
  { label: "Math block", detail: "LaTeX formula", insert: insertText("$$\n\n$$", 3) },
  { label: "Today's date", detail: "Insert the current date", insert: (view, from, to) => {
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, "0");
      const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
      view.dispatch({ changes: { from, to, insert: today }, selection: { anchor: from + today.length } });
    } },
];

function slashSource(context: CompletionContext) {
  const match = context.matchBefore(/\/[\w-]*$/);
  if (!match) return null;
  if (match.from > 0) {
    const before = context.state.sliceDoc(match.from - 1, match.from);
    if (!/\s/.test(before)) return null;
  }
  const options: Completion[] = SLASH_ITEMS.map((item) => ({
    label: item.label,
    detail: item.detail,
    type: "keyword",
    // "from" is one past the slash so the filter matches the typed word; replace from the slash.
    apply: (view: EditorView, _completion: Completion, from: number, to: number) => {
      item.insert(view, from - 1, to);
    },
  }));
  return { from: match.from + 1, options, filter: true };
}

/* ---------- Wikilinks ---------- */

/** Offers note names after "[[" and closes the brackets. */
function wikilinkSource(getPaths: () => string[]) {
  return (context: CompletionContext) => {
    const match = context.matchBefore(/\[\[[^\]\n|#]*$/);
    if (!match) return null;
    const paths = getPaths().map((p) => p.replace(/\.md$/i, ""));
    const bases = new Map<string, number>();
    for (const p of paths) {
      const base = p.split("/").pop() ?? p;
      bases.set(base, (bases.get(base) ?? 0) + 1);
    }
    const options: Completion[] = paths.map((p) => {
      const base = p.split("/").pop() ?? p;
      // Use the full path when two notes share a name, so the link stays unambiguous.
      const target = (bases.get(base) ?? 0) > 1 ? p : base;
      return {
        label: target,
        detail: target !== p ? p : undefined,
        type: "text",
        apply: (view: EditorView, _completion: Completion, from: number, to: number) => {
          const closed = view.state.sliceDoc(to, to + 2) === "]]";
          view.dispatch({
            changes: { from, to: closed ? to + 2 : to, insert: `${target}]]` },
            selection: { anchor: from + target.length + 2 },
          });
        },
      };
    });
    return { from: match.from + 2, options, filter: true };
  };
}

const WIKILINK = /\[\[([^\]\n]+?)\]\]/g;

/** The wikilink target under a document position, if any. */
function wikilinkAt(view: EditorView, pos: number): string | null {
  const line = view.state.doc.lineAt(pos);
  for (const match of line.text.matchAll(WIKILINK)) {
    const start = line.from + (match.index ?? 0);
    if (pos >= start && pos <= start + match[0].length) return wikilinkTarget(match[1]) || null;
  }
  return null;
}

/* ---------- Public bundle ---------- */

export function notesEditorExtensions(options: {
  live: boolean;
  onImage: ImageHandler;
  /** Opens the note a [[wikilink]] points to. */
  onOpenLink: (target: string) => void;
  /** Current note paths, read when "[[" is typed. */
  getNotePaths: () => string[];
}) {
  const extensions = [
    autocompletion({ override: [slashSource, wikilinkSource(options.getNotePaths)], activateOnTyping: true }),
    taskKeyAssigner,
    EditorView.domEventHandlers({
      mousedown(event, view) {
        if (!(event.ctrlKey || event.metaKey) || event.button !== 0) return false;
        const pos = view.posAtCoords({ x: event.clientX, y: event.clientY });
        const target = pos === null ? null : wikilinkAt(view, pos);
        if (!target) return false;
        event.preventDefault();
        options.onOpenLink(target);
        return true;
      },
      paste(event, view) {
        const files = Array.from(event.clipboardData?.files ?? []).filter((f) => f.type.startsWith("image/"));
        if (files.length === 0) return false;
        event.preventDefault();
        void insertImages(view, files, options.onImage);
        return true;
      },
      drop(event, view) {
        const files = Array.from(event.dataTransfer?.files ?? []).filter((f) => f.type.startsWith("image/"));
        if (files.length === 0) return false;
        event.preventDefault();
        const pos = view.posAtCoords({ x: event.clientX, y: event.clientY }) ?? view.state.selection.main.head;
        view.dispatch({ selection: { anchor: pos } });
        void insertImages(view, files, options.onImage);
        return true;
      },
    }),
  ];
  if (options.live) extensions.push(livePreviewPlugin, liveTables, livePreviewTheme);
  return extensions;
}

async function insertImages(view: EditorView, files: File[], onImage: ImageHandler) {
  for (const file of files) {
    const markdownPath = await onImage(file);
    if (!markdownPath) continue;
    const alt = file.name.replace(/\.[^.]+$/, "") || "image";
    const pos = view.state.selection.main.head;
    const text = `![${alt}](${markdownPath})\n`;
    view.dispatch({ changes: { from: pos, insert: text }, selection: { anchor: pos + text.length } });
  }
}
