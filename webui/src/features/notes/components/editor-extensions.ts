// src/features/notes/components/editor-extensions.ts
/**
 * CodeMirror extensions for the notes editor:
 *  - slash menu: type "/" at the start of a word to insert Markdown blocks
 *  - Live Preview: while not editing a line, its Markdown markers are hidden
 *    and headings, bold, italics and links are styled in place
 *  - paste or drop an image to attach it to the note
 */
import { autocompletion, type Completion, type CompletionContext } from "@codemirror/autocomplete";
import { syntaxTree } from "@codemirror/language";
import { Decoration, EditorView, ViewPlugin, type DecorationSet, type ViewUpdate } from "@codemirror/view";
import type { Range } from "@codemirror/state";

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
      const today = new Date().toISOString().slice(0, 10);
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

/* ---------- Live Preview ---------- */

const HIDDEN_MARKS = new Set(["HeaderMark", "EmphasisMark", "LinkMark", "URL", "CodeMark"]);

function buildLiveDecorations(view: EditorView): DecorationSet {
  const { state } = view;
  const active = new Set<number>();
  for (const range of state.selection.ranges) {
    const first = state.doc.lineAt(range.from).number;
    const last = state.doc.lineAt(range.to).number;
    for (let n = first; n <= last; n += 1) active.add(n);
  }

  const ranges: Range<Decoration>[] = [];
  const hide = Decoration.replace({});

  for (const { from, to } of view.visibleRanges) {
    syntaxTree(state).iterate({
      from,
      to,
      enter(node) {
        const line = state.doc.lineAt(node.from);
        const isActive = active.has(line.number);
        const name = node.name;

        const heading = /^ATXHeading([1-6])$/.exec(name);
        if (heading) {
          ranges.push(Decoration.line({ class: `cm-live-h${heading[1]}` }).range(line.from));
          return;
        }
        if (name === "StrongEmphasis") {
          ranges.push(Decoration.mark({ class: "cm-live-strong" }).range(node.from, node.to));
          return;
        }
        if (name === "Emphasis") {
          ranges.push(Decoration.mark({ class: "cm-live-em" }).range(node.from, node.to));
          return;
        }
        if (name === "Link") {
          ranges.push(Decoration.mark({ class: "cm-live-link" }).range(node.from, node.to));
          return;
        }

        if (!isActive && HIDDEN_MARKS.has(name)) {
          // Inline code markers only; fenced code fences stay visible so blocks still read as code.
          if (name === "CodeMark" && node.node.parent?.name !== "InlineCode") return;
          let end = node.to;
          // Hide the space that follows a heading marker too.
          if (name === "HeaderMark" && state.sliceDoc(end, end + 1) === " ") end += 1;
          if (end > node.from) ranges.push(hide.range(node.from, end));
        }
      },
    });
  }

  return Decoration.set(ranges, true);
}

const livePreviewPlugin = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;
    constructor(view: EditorView) {
      this.decorations = buildLiveDecorations(view);
    }
    update(update: ViewUpdate) {
      if (update.docChanged || update.viewportChanged || update.selectionSet) {
        this.decorations = buildLiveDecorations(update.view);
      }
    }
  },
  { decorations: (plugin) => plugin.decorations },
);

const livePreviewTheme = EditorView.baseTheme({
  ".cm-live-h1": { fontSize: "1.6em", fontWeight: "700", lineHeight: "1.4" },
  ".cm-live-h2": { fontSize: "1.35em", fontWeight: "700", lineHeight: "1.4" },
  ".cm-live-h3": { fontSize: "1.15em", fontWeight: "600" },
  ".cm-live-h4, .cm-live-h5, .cm-live-h6": { fontWeight: "600" },
  ".cm-live-strong": { fontWeight: "700" },
  ".cm-live-em": { fontStyle: "italic" },
  ".cm-live-link": { textDecoration: "underline", textUnderlineOffset: "2px" },
});

/* ---------- Public bundle ---------- */

export function notesEditorExtensions(options: { live: boolean; onImage: ImageHandler }) {
  const extensions = [
    autocompletion({ override: [slashSource], activateOnTyping: true }),
    EditorView.domEventHandlers({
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
  if (options.live) extensions.push(livePreviewPlugin, livePreviewTheme);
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
